"""Read-only KIS end-of-day minute collection for current and archived leaders."""
import os,json,time,urllib.request,urllib.parse,datetime as dt
from pathlib import Path
from leader_targets import tracked, regular_ok
BASE="https://openapi.koreainvestment.com:9443"
ROOT=Path(__file__).resolve().parent
def request(path,headers=None,params=None,body=None):
    url=BASE+path+("?" + urllib.parse.urlencode(params) if params else "")
    req=urllib.request.Request(url,headers=headers or {},data=json.dumps(body).encode() if body else None)
    try:
        with urllib.request.urlopen(req,timeout=25) as resp:
            return json.load(resp)
    except Exception as exc:
        raise RuntimeError("KIS request failed: "+type(exc).__name__) from None
def minute(t):
    return int(t[:2])*60+int(t[2:4])
def clock(m):
    return f"{m//60:02d}{m%60:02d}00"
def _collect_regular(headers,code,day,market="J",start=540,end=930):
    rows={}; cursor=clock(end)
    for _ in range(65 if market=="UN" else 30):
        time.sleep(.55)
        j=request("/uapi/domestic-stock/v1/quotations/inquire-time-dailychartprice",headers,{"FID_COND_MRKT_DIV_CODE":market,"FID_INPUT_ISCD":code,"FID_INPUT_HOUR_1":cursor,"FID_INPUT_DATE_1":day,"FID_PW_DATA_INCU_YN":"N","FID_FAKE_TICK_INCU_YN":""})
        if j.get("rt_cd")!="0": raise RuntimeError("minute API rejected request")
        page=[]
        for r in j.get("output2",[]):
            t=r.get("stck_cntg_hour","")
            if r.get("stck_bsop_date")!=day or len(t)!=6 or not t.isdigit() or not start<=minute(t)<=end: continue
            if t>cursor: continue
            try:
                o,h,l,c,v=(int(r[k]) for k in ("stck_oprc","stck_hgpr","stck_lwpr","stck_prpr","cntg_vol"))
                if not (0<l<=min(o,c)<=max(o,c)<=h and v>=0): continue
                a=r.get("acml_tr_pbmn")
                rows[t]={"time":t,"open":o,"high":h,"low":l,"close":c,"volume":v,"cumulativeValue":int(a) if a and str(a).isdigit() else None}
                page.append(t)
            except (KeyError,ValueError,TypeError): continue
        if not page: break
        oldest=min(page)
        if minute(oldest)<=start: break
        next_cursor=clock(minute(oldest)-1)
        if next_cursor>=cursor: break
        cursor=next_cursor
    return [rows[t] for t in sorted(rows)]
def collect(headers,code,day,market="J",start=540,end=930,diagnostics=None,past_data="N"):
    # Do not change the regular-market collector as part of the UN-only fix.
    if market!="UN":
        return _collect_regular(headers,code,day,market,start,end)
    from minute_quality import minute_index
    rows={}; cursor=end
    calls=0; trace=[]; stop="page_limit"; empty_steps=0
    # Retry the same cursor before a bounded backward search. Never invent missing rows.
    for _ in range(160 if market=="UN" else 30):
        page={}
        for attempt in range(3):
            time.sleep(.55 if attempt==0 else 2**attempt)
            calls+=1; raw=[]; error=None
            try:
                j=request("/uapi/domestic-stock/v1/quotations/inquire-time-dailychartprice",headers,{"FID_COND_MRKT_DIV_CODE":market,"FID_INPUT_ISCD":code,"FID_INPUT_HOUR_1":clock(cursor),"FID_INPUT_DATE_1":day,"FID_PW_DATA_INCU_YN":past_data,"FID_FAKE_TICK_INCU_YN":""})
                if j.get("rt_cd")!="0": raise RuntimeError("minute API rejected request")
                raw=j.get("output2",[])
                if not isinstance(raw,list): raise ValueError("invalid page")
                for r in raw:
                    if not isinstance(r,dict): continue
                    t=r.get("stck_cntg_hour"); m=minute_index(t)
                    if r.get("stck_bsop_date")!=day or m is None or not start<=m<=cursor: continue
                    try:
                        o,h,l,c,v=(int(r[k]) for k in ("stck_oprc","stck_hgpr","stck_lwpr","stck_prpr","cntg_vol"))
                        if not (0<l<=min(o,c)<=max(o,c)<=h and v>=0): continue
                        a=r.get("acml_tr_pbmn")
                        page[t]={"time":t,"open":o,"high":h,"low":l,"close":c,"volume":v,"cumulativeValue":int(a) if a and str(a).isdigit() else None}
                    except (KeyError,ValueError,TypeError): continue
            except (RuntimeError,ValueError,TypeError) as exc:
                page={};error=type(exc).__name__
            trace.append({"cursor":clock(cursor),"returned":len(raw),"accepted":len(page),"attempt":attempt+1,"error":error})
            if page: break
        if not page:
            if market=="UN" and cursor>start and empty_steps<3:
                empty_steps+=1; cursor=max(start,cursor-5); continue
            stop="no_progress"; break
        empty_steps=0; rows.update(page)
        oldest=minute(min(page))
        if oldest<=start:
            stop="start_reached"; break
        cursor=oldest-1
    if diagnostics is not None:
        diagnostics.update(stop=stop,calls=calls,pages=trace,pastData=past_data)
    return [rows[t] for t in sorted(rows)]
def aggregate(rows,start=540):
    buckets={}; prev=None
    for r in rows:
        m=minute(r["time"]); key=clock(m//5*5)
        a=r["cumulativeValue"]
        # Use actual cumulative differences only when consecutive timestamps and plausible OHLC bounds.
        value=None
        if prev is not None and minute(prev["time"])+1==m and a is not None and prev["cumulativeValue"] is not None:
            delta=a-prev["cumulativeValue"]
            if r["low"]*r["volume"]<=delta<=r["high"]*r["volume"]: value=delta
        if value is None and m==start and a is not None and r["low"]*r["volume"]<=a<=r["high"]*r["volume"]: value=a
        exact=value is not None
        if not exact: value=round((r["open"]+r["high"]+r["low"]+r["close"])*r["volume"]/4)
        b=buckets.setdefault(key,{"time":key,"open":r["open"],"high":r["high"],"low":r["low"],"close":r["close"],"volume":0,"value":0,"estimatedMinutes":0,"minutes":0})
        b["high"]=max(b["high"],r["high"]);b["low"]=min(b["low"],r["low"]);b["close"]=r["close"];b["volume"]+=r["volume"];b["value"]+=value;b["estimatedMinutes"]+=int(not exact);b["minutes"]+=1
        prev=r
    return list(buckets.values())
def analyze(bars,close):
    # Top value candles are observations, not confirmed price-by-price volume profiles.
    ranked=sorted((b for b in bars if b["volume"]>0),key=lambda b:b["value"],reverse=True)[:5]
    return [{**b,"classification":"잠재 저항" if b["low"]>close else "잠재 지지" if b["high"]<close else "현재가 포함 거래 집중"} for b in ranked]
def write(path,obj):
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix(".tmp");tmp.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf-8");tmp.replace(path)
def read(path):
    return json.loads(path.read_text(encoding="utf-8"))

def target_date(market, selection, now, automatic):
    target=dt.date.fromisoformat(market["date"])
    if target<dt.date.fromisoformat(selection["date"]) or target>now.date():
        return None
    if automatic and (target!=now.date() or now.hour<16 or now.weekday()>=5):
        return None
    return target

def quality(obj):
    bars=obj.get("bars",[])
    return (obj.get("coverage",{}).get("minutes",0),-sum(b.get("estimatedMinutes",0) for b in bars))

def main():
    data=read(ROOT/"leaders.json")
    market=read(ROOT/"latest.json")
    now=dt.datetime.now(dt.timezone(dt.timedelta(hours=9)))
    target=target_date(market,data,now,os.environ.get("KIS_AUTO")=="1")
    if target is None:
        print("Skip: no eligible confirmed trading date")
        return
    date=target.isoformat()
    day=target.strftime("%Y%m%d")
    targets=tracked(ROOT,date)
    if not targets:
        print("Skip: no selected leaders")
        return
    key=os.environ.get("KIS_APP_KEY","");secret=os.environ.get("KIS_APP_SECRET","")
    if not key or not secret: raise SystemExit("KIS credentials missing")
    market_rows={r["code"]:r for r in market.get("rows",[]) if r.get("date")==date and not r.get("warning") and isinstance(r.get("close"),int) and r["close"]>0}
    token=request("/oauth2/tokenP",{"content-type":"application/json"},body={"grant_type":"client_credentials","appkey":key,"appsecret":secret}).get("access_token")
    if not token: raise SystemExit("KIS authentication failed")
    headers={"authorization":"Bearer "+token,"appkey":key,"appsecret":secret,"tr_id":"FHKST03010230","custtype":"P","content-type":"application/json"}
    from scan import inspect_stock
    ref_path=ROOT/"regular-daily"/(date+".json")
    references=read(ref_path) if ref_path.exists() else {}
    results=[]
    for r in targets.values():
        code=r["code"]
        if not isinstance(code,str) or len(code)!=6 or not code.isascii() or not code.isalnum():
            print("Skip: invalid stock code")
            continue
        path=ROOT/"intraday"/code/(date+".json")
        try:
            old=read(path) if path.exists() else None
        except (ValueError,OSError):
            old=None
        daily=references.get(code) or market_rows.get(code)
        if not daily:
            daily=inspect_stock(dict(itemCode=code,stockName=r.get("name",code),market="KRX"),date)
        if daily.get("warning") or daily.get("date")!=date:
            daily=None
        else:
            references[code]={k:daily.get(k) for k in ("code","date","open","high","low","close","volume","value")}
        if regular_ok(old,code,date,daily):
            results.append({**{k:v for k,v in old.items() if k!="bars"},"retained":True})
            continue
        try:
            rows=collect(headers,code,day);bars=aggregate(rows)
            if not bars: raise RuntimeError("empty response")
            coverage={"minutes":len(rows),"first":rows[0]["time"],"last":rows[-1]["time"]}
            status="partial"
            close=rows[-1]["close"]
            close_source="KIS last regular minute"
            obj={"code":code,"date":date,"source":"KIS KRX 1-minute aggregated to 5-minute","status":status,"coverage":coverage,"close":close,"closeSource":close_source,"bars":bars,"clusters":analyze(bars,close) if close else []}
            obj["alertEnabled"]=False
            obj["priceLevelsEligible"]=regular_ok(obj,code,date,daily)
            if obj["priceLevelsEligible"]:
                obj["status"]="reconciled"
            else:
                obj["status"]="partial"
                obj["clusters"]=[]
            if old and not obj["priceLevelsEligible"] and quality(old)>quality(obj):
                obj=old
                print(code,"retained better existing coverage")
            else:
                write(path,obj)
            results.append({k:v for k,v in obj.items() if k!="bars"})
            print(code,obj["status"],obj["coverage"]["minutes"],"minutes")
        except Exception as exc:
            if old and old.get("bars"):
                results.append({k:v for k,v in old.items() if k!="bars"})
                print(code,"retained previous same-day data",type(exc).__name__)
            else:
                results.append({"code":code,"date":date,"status":"failed","clusters":[]})
                print(code,"collection failed",type(exc).__name__)
    write(ref_path,references)
    for result in results:
        code=result["code"]
        saved=ROOT/"intraday"/code/(date+".json")
        try:
            archive=read(saved) if saved.exists() else None
        except (ValueError,OSError):
            archive=None
        ok=regular_ok(archive,code,date,references.get(code))
        result["priceLevelsEligible"]=ok
        result["status"]="reconciled" if ok else "partial" if archive else "failed"
        result["clusters"]=analyze(archive["bars"],archive["close"]) if ok else []
        if not ok:
            print(f"Regular minute validation failed for {code} {date}")
        result["selectedDate"]=targets[code]["selectedDate"]
        result["alertEnabled"]=False
    if len(results)!=len(targets):
        raise RuntimeError("Incomplete target list")
    passed=sum(r["priceLevelsEligible"] for r in results)
    print("Regular leader coverage",date,passed,"/",len(targets))
    if passed!=len(targets) and os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"],"a") as log:
            print("KRX",date,passed,"/",len(targets),"미검증",*[r["code"] for r in results if not r["priceLevelsEligible"]],file=log)
    write(ROOT/"price-clusters.json",{"date":date,"expected":len(targets),"reconciled":passed,"complete":passed==len(targets),"selectionDate":data["date"],"results":results,"note":"5분봉 고저 범위는 가격별 실제 체결금액 분포가 아닌 후보 구간"})
if __name__=="__main__":main()
