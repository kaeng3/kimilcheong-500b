"""Read-only UN minute probe and independent archive. Never substitutes KRX bars."""
import datetime as dt
import os
from pathlib import Path
from collect_leader_minutes import request,collect,aggregate,read,write
from scan import KST,evaluate,THRESHOLD_150,THRESHOLD
from minute_quality import usable

def read_existing(path):
    try:
        return read(path) if path.exists() else None
    except (OSError,ValueError):
        return None

def main():
    root=Path("integrated")
    probe=not (root/"latest.json").exists()
    if probe:
        data=read(Path("kis-market-comparison.json"))
        date=data["date"]
        selected=[dict(code=r["code"],name=r["name"],**r["markets"]["UN"]) for r in data["rows"] if r["markets"]["UN"].get("reference500B") or r["markets"]["UN"].get("reference150B")]
        # Probe only: the prior comparison used regular previous close.
        selected=sorted(selected,key=lambda r:r["value"],reverse=True)[:7]
    else:
        a=read(root/"latest.json");b=read(root/"150b.json");date=a["date"]
        if b["date"]!=date: raise RuntimeError("Date mismatch")
        selected=[]
        for r in a["rows"]+b["rows"]:
            x=evaluate(r);g=x.get("gates")
            if r.get("date")==date and not x.get("warning") and g and all(g[1:]) and x["value"]>=THRESHOLD_150: selected.append(x)
    now=dt.datetime.now(KST);target=dt.date.fromisoformat(date)
    if target>now.date() or (target==now.date() and now.hour<20):raise RuntimeError("After close only")
    key=os.environ["KIS_APP_KEY"];secret=os.environ["KIS_APP_SECRET"]
    token=request("/oauth2/tokenP",{"content-type":"application/json"},body={"grant_type":"client_credentials","appkey":key,"appsecret":secret}).get("access_token")
    if not token:raise RuntimeError("Authentication failed")
    headers={"authorization":"Bearer "+token,"appkey":key,"appsecret":secret,"tr_id":"FHKST03010230","custtype":"P","content-type":"application/json"}
    reports=[]
    for r in selected:
        code=r["code"];path=root/"intraday"/code/(date+".json")
        diagnostics={}
        try:
            minutes=collect(headers,code,target.strftime("%Y%m%d"),market="UN",start=480,end=1200,diagnostics=diagnostics)
            if not minutes:raise ValueError("No dated UN minutes")
            bars=aggregate(minutes,start=480)
            vol=sum(b["volume"] for b in bars);val=sum(b["value"] for b in bars)
            coverage={"minutes":len(minutes),"first":minutes[0]["time"],"last":minutes[-1]["time"],"volumeRatio":vol/r["volume"] if r["volume"] else None,"valueRatio":val/r["value"] if r["value"] else None,"closeMatches":minutes[-1]["close"]==r["close"],"estimatedMinutes":sum(b["estimatedMinutes"] for b in bars)}
            # No completeness claim based on clock alone; inactive intervals may have no executions.
            reconciled=coverage["closeMatches"] and coverage["volumeRatio"] is not None and abs(coverage["volumeRatio"]-1)<=.005 and coverage["valueRatio"] is not None and abs(coverage["valueRatio"]-1)<=.01
            obj={"code":code,"date":date,"source":"KIS UN minute, requested 08:00–20:00","status":"reconciled" if reconciled else "partial","coverage":coverage,"bars":bars,"close":r["close"],"probe":probe}
            obj["diagnostics"]=diagnostics
            eligible=usable(obj,code,date,r)
            obj["status"]="reconciled" if eligible else "partial"
            obj["priceLevelsEligible"]=eligible
            obj["alertEnabled"]=False
            old=read_existing(path)
            if usable(old,code,date,r) and not eligible:
                obj=old
                reports.append({**{k:v for k,v in obj.items() if k!="bars"},"retained":True,"latestAttempt":diagnostics,"priceLevelsEligible":True,"alertEnabled":False})
            else:
                write(path,obj)
                reports.append({k:v for k,v in obj.items() if k!="bars"})
            print(code,obj["status"],obj["coverage"],flush=True)
        except Exception as exc:
            old=read_existing(path)
            if usable(old,code,date,r):
                reports.append({**{k:v for k,v in old.items() if k!="bars"},"retained":True,"error":type(exc).__name__,"latestAttempt":diagnostics,"priceLevelsEligible":True,"alertEnabled":False})
            else:
                reports.append({"code":code,"date":date,"status":"failed","error":type(exc).__name__,"diagnostics":diagnostics,"priceLevelsEligible":False,"alertEnabled":False})
            print(code,"failed",type(exc).__name__,flush=True)
    counts={k:sum(r["status"]==k for r in reports) for k in ("reconciled","partial","failed")}
    write(root/"minute-report.json",{"date":date,"probe":probe,"expected":len(selected),**counts,"complete":bool(selected) and counts["reconciled"]==len(selected),"results":reports})
    # Persist even an all-failed report so stale success cannot mask an outage.
if __name__=="__main__":main()
