"""Bounded KIS venue replay for eight saved partial sessions, no trading."""
from repair_integrated_minutes_20261218 import DATE,TARGETS,PROTECTED,daily,read,path,digest,write,os,request,Path
from collect_leader_minutes import clock,minute
from minute_quality import minute_index
from collections import defaultdict
import time

OUT=Path("repair-results")/DATE

def fetch(headers,code,venue):
    assert code in TARGETS and venue in ("J","NX")
    start,end=(540,930) if venue=="J" else (480,1200)
    cursor=end-1; rows={}; trace=[]; errors=0
    for _ in range(80):
        time.sleep(.55)
        params=dict(FID_COND_MRKT_DIV_CODE=venue,FID_INPUT_ISCD=code,FID_INPUT_HOUR_1=clock(cursor),
                    FID_INPUT_DATE_1=DATE.replace("-",""),FID_PW_DATA_INCU_YN="Y",FID_FAKE_TICK_INCU_YN="")
        try:
            resp=request("/uapi/domestic-stock/v1/quotations/inquire-time-dailychartprice",headers,params)
            if resp.get("rt_cd")!="0":raise RuntimeError("rejected")
            raw=resp.get("output2") or []
            if not isinstance(raw,list):raise ValueError("unexpected payload")
        except (ValueError,RuntimeError):
            errors+=1
            if errors>=3:raise
            time.sleep(2);continue
        accepted=[]
        for r in raw:
            t=r.get("stck_cntg_hour");m=minute_index(t)
            if r.get("stck_bsop_date")!=params["FID_INPUT_DATE_1"] or m is None or not start<=m<=cursor:continue
            o,h,l,c,v=[int(r[k]) for k in ("stck_oprc","stck_hgpr","stck_lwpr","stck_prpr","cntg_vol")]
            if not v:continue
            if v<0 or not 0<l<=min(o,c)<=max(o,c)<=h:raise ValueError("bad row")
            a=r.get("acml_tr_pbmn")
            row=(o,h,l,c,v,int(a) if str(a).isdigit() else None)
            if t in rows and rows[t]!=row:raise ValueError("conflicting duplicate")
            rows[t]=row;accepted.append(m)
        trace.append([clock(cursor),len(raw),len(set(accepted))])
        if cursor==start or (accepted and min(accepted)==start):break
        cursor=max(start,min(accepted)-1 if accepted else cursor-60)
    return rows,trace

def combine(markets,d):
    by_time=defaultdict(list); stats={}
    for venue,rows in markets.items():
        prev=0;volume=value=estimated=0
        for t,(o,h,l,c,v,a) in sorted(rows.items()):
            delta=a-prev if a is not None and prev is not None else None
            prev=a
            approx=delta is None or not l*v<=delta<=h*v
            if approx:delta=round((o+h+l+c)*v/4)
            by_time[t].append((o,h,l,c,v,delta,approx))
            volume+=v;value+=delta;estimated+=int(approx)
        stats[venue]=dict(minutes=len(rows),volume=volume,value=value,estimated=estimated)
    bars=[]
    for t,rs in sorted(by_time.items()):
        opens=sorted({r[0] for r in rs});closes=sorted({r[3] for r in rs})
        bars.append(dict(time=t,open=opens[0] if len(opens)==1 else None,close=closes[0] if len(closes)==1 else None,
            high=max(r[1] for r in rs),low=min(r[2] for r in rs),volume=sum(r[4] for r in rs),value=sum(r[5] for r in rs),
            estimated=any(r[6] for r in rs)))
    v=sum(b["volume"] for b in bars);a=sum(b["value"] for b in bars)
    prices=dict(open=bars[0]["open"],close=bars[-1]["close"],high=max(b["high"] for b in bars),low=min(b["low"] for b in bars)) if bars else {}
    matches={k:prices.get(k)==d[k] for k in ("open","high","low","close")}
    ok=len(bars)>=5 and all(matches.values()) and abs(v/d["volume"]-1)<=.005 and abs(a/d["value"]-1)<=.01
    return bars,dict(venues=stats,minutes=len(bars),volume=v,value=a,volumeRatio=v/d["volume"],valueRatio=a/d["value"],
        prices=prices,matches=matches,estimated=sum(b["estimated"] for b in bars),
        ambiguous=sum(b["open"] is None or b["close"] is None for b in bars),dailyMatched=ok,alertEnabled=False)

def run():
    before={c:digest(c) for c in PROTECTED}
    assert all(read(path(c))["status"]=="partial" and read(path(c))["date"]==DATE for c in TARGETS)
    key=os.environ["KIS_APP_KEY"];secret=os.environ["KIS_APP_SECRET"]
    token=request("/oauth2/tokenP",{"content-type":"application/json"},body={"grant_type":"client_credentials","appkey":key,"appsecret":secret})["access_token"]
    headers={"authorization":"Bearer "+token,"appkey":key,"appsecret":secret,"tr_id":"FHKST03010230","custtype":"P","content-type":"application/json"}
    results={}
    for code in TARGETS:
        venues={};trace={};errors={}
        old=read(OUT/(code+".json"))
        venues["J"]=old["venueRows"]["J"]
        trace["J"]=read(OUT/"report.json")["results"][code]["trace"]["J"]
        nxday=None
        try:
            time.sleep(.6)
            q=request("/uapi/domestic-stock/v1/quotations/inquire-daily-itemchartprice",
              {**headers,"tr_id":"FHKST03010100"},dict(FID_COND_MRKT_DIV_CODE="NX",FID_INPUT_ISCD=code,
              FID_INPUT_DATE_1="20261218",FID_INPUT_DATE_2="20261218",FID_PERIOD_DIV_CODE="D",FID_ORG_ADJ_PRC="1"))
            if q.get("rt_cd")=="0":
                nxday=next(({k:int(r[k]) for k in ("acml_vol","acml_tr_pbmn")} for r in q.get("output2",[]) if r.get("stck_bsop_date")=="20261218"),None)
        except Exception: pass
        for venue in ("NX",):
            try:venues[venue],trace[venue]=fetch(headers,code,venue)
            except Exception as e:errors[venue]=type(e).__name__
        bars,s=combine(venues,daily(code))
        if errors:s["dailyMatched"]=False
        results[code]=dict(**s,errors=errors,trace=trace,nxDaily=nxday,historyOption="Y",bothVenues=bool(venues.get("NX") and venues.get("J")))
        print(code,s,errors,flush=True)
        write(OUT/(code+".json"),dict(code=code,date=DATE,source="KIS J + NX",venueRows=venues,bars=bars,summary=s,errors=errors))
    assert before=={c:digest(c) for c in PROTECTED}
    write(OUT/"report.json",dict(date=DATE,protected=before,results=results))

if __name__=="__main__":run()
