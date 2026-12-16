"""Read-only KIS end-of-day minute collection for leaders.json only."""
import os,json,time,urllib.request,urllib.parse,datetime as dt
from pathlib import Path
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
def collect(headers,code,day):
    rows={}; cursor="153000"
    for _ in range(30):
        time.sleep(.55)
        j=request("/uapi/domestic-stock/v1/quotations/inquire-time-dailychartprice",headers,{"FID_COND_MRKT_DIV_CODE":"J","FID_INPUT_ISCD":code,"FID_INPUT_HOUR_1":cursor,"FID_INPUT_DATE_1":day,"FID_PW_DATA_INCU_YN":"N","FID_FAKE_TICK_INCU_YN":""})
        if j.get("rt_cd")!="0": raise RuntimeError("minute API rejected request")
        page=[]
        for r in j.get("output2",[]):
            t=r.get("stck_cntg_hour","")
            if r.get("stck_bsop_date")!=day or len(t)!=6 or not t.isdigit() or not 540<=minute(t)<=930: continue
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
        if minute(oldest)<=540: break
        next_cursor=clock(minute(oldest)-1)
        if next_cursor>=cursor: break
        cursor=next_cursor
    return [rows[t] for t in sorted(rows)]
def aggregate(rows):
    buckets={}; prev=None
    for r in rows:
        m=minute(r["time"]); key=clock(m//5*5)
        a=r["cumulativeValue"]
        # Use actual cumulative differences only when consecutive timestamps and plausible OHLC bounds.
        value=None
        if prev is not None and minute(prev["time"])+1==m and a is not None and prev["cumulativeValue"] is not None:
            delta=a-prev["cumulativeValue"]
            if r["low"]*r["volume"]<=delta<=r["high"]*r["volume"]: value=delta
        if value is None and m==540 and a is not None and r["low"]*r["volume"]<=a<=r["high"]*r["volume"]: value=a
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
def main():
    key=os.environ.get("KIS_APP_KEY","");secret=os.environ.get("KIS_APP_SECRET","")
    if not key or not secret: raise SystemExit("KIS credentials missing")
    data=json.loads((ROOT/"leaders.json").read_text(encoding="utf-8"))
    day=dt.date.fromisoformat(data["date"]).strftime("%Y%m%d")
    token=request("/oauth2/tokenP",{"content-type":"application/json"},{"":""} if False else None,{"grant_type":"client_credentials","appkey":key,"appsecret":secret}).get("access_token")
    if not token: raise SystemExit("KIS authentication failed")
    headers={"authorization":"Bearer "+token,"appkey":key,"appsecret":secret,"tr_id":"FHKST03010230","custtype":"P","content-type":"application/json"}
    results=[]
    for r in data["leaders"]:
        code=r["code"]
        try:
            rows=collect(headers,code,day);bars=aggregate(rows)
            if not bars: raise RuntimeError("empty response")
            coverage={"minutes":len(rows),"first":rows[0]["time"],"last":rows[-1]["time"]}
            status="complete_window" if minute(rows[0]["time"])<=541 and minute(rows[-1]["time"])>=929 and len(rows)>=385 else "partial"
            obj={"code":code,"date":data["date"],"source":"KIS KRX 1-minute aggregated to 5-minute","status":status,"coverage":coverage,"bars":bars,"clusters":analyze(bars,r["close"])}
            write(ROOT/"intraday"/code/(data["date"]+".json"),obj)
            results.append({k:v for k,v in obj.items() if k!="bars"})
            print(code,status,len(rows),"minutes")
        except Exception as exc:
            results.append({"code":code,"date":data["date"],"status":"failed","clusters":[]})
            print(code,"collection failed",type(exc).__name__)
    write(ROOT/"price-clusters.json",{"date":data["date"],"results":results,"note":"5분봉 고저 범위는 가격별 실제 체결금액 분포가 아닌 후보 구간"})
    if not any(r["status"]!="failed" for r in results): raise SystemExit("No minute data collected")
if __name__=="__main__":main()
