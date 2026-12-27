"""Read-only UN minute probe and independent archive. Venue recovery requires daily reconciliation."""
import datetime as dt
import os
from pathlib import Path
from collect_leader_minutes import request,collect,aggregate,read,write
from scan import KST,evaluate,THRESHOLD_150,THRESHOLD
from minute_quality import usable
from venue_minutes import fallback
from restricted_levels import restricted
from leader_targets import integrated_targets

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
        selected=integrated_targets(root,date,selected)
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
        if r.get("followUp") and not all(isinstance(r.get(k),int) and r[k]>0 for k in ("open","high","low","close","volume","value")):
            reports.append(dict(code=code,date=date,status="failed",reason="missing UN daily",priceLevelsEligible=False,alertEnabled=False))
            continue
        old=read_existing(path)
        if usable(old,code,date,r) and not probe:
            reports.append({**{k:v for k,v in old.items() if k!="bars"},"retained":True,"alertEnabled":False})
            continue
        obj=None
        session_audit={}
        try:
            minutes=collect(headers,code,target.strftime("%Y%m%d"),market="UN",start=480,end=1200,diagnostics=diagnostics)
            if minutes:
                bars=aggregate(minutes,start=480)
                coverage=dict(minutes=len(minutes),first=minutes[0]["time"],last=minutes[-1]["time"],
                    volumeRatio=sum(b["volume"] for b in bars)/r["volume"],valueRatio=sum(b["value"] for b in bars)/r["value"],
                    closeMatches=minutes[-1]["close"]==r["close"],estimatedMinutes=sum(b["estimatedMinutes"] for b in bars))
                obj=dict(code=code,date=date,source="KIS UN minute, requested 08:00–20:00",status="reconciled",
                         coverage=coverage,bars=bars,close=r["close"],probe=probe,diagnostics=diagnostics,alertEnabled=False)
                obj["priceLevelsEligible"]=usable(obj,code,date,r)
                if not obj["priceLevelsEligible"]:obj["status"]="partial"
        except Exception as exc:
            diagnostics["unError"]=type(exc).__name__
        if not probe and not usable(obj,code,date,r):
            try:
                candidate=fallback(headers,date,code,r,session_audit=session_audit)
                if (usable(candidate,code,date,r) or not obj
                        or restricted(candidate,code,date,r,root,session_audit.get("evidenceDocument"))
                        or candidate["coverage"]["minutes"]>obj["coverage"]["minutes"]):
                    candidate["diagnostics"]["UN"]=diagnostics
                    obj=candidate
            except Exception as exc:
                diagnostics["venueError"]=type(exc).__name__
        if not usable(obj,code,date,r) and old and old.get("status")=="partial" and old.get("date")==date and old.get("code")==code and old.get("coverage",{}).get("minutes",0)>=(obj or {}).get("coverage",{}).get("minutes",0):
            reports.append({**{k:v for k,v in old.items() if k!="bars"},"retained":True,"latestAttempt":diagnostics,"priceLevelsEligible":False,"alertEnabled":False})
        elif obj:
            write(path,obj)
            reports.append({k:v for k,v in obj.items() if k!="bars"})
        else:
            reports.append(dict(code=code,date=date,status="failed",diagnostics=diagnostics,priceLevelsEligible=False,alertEnabled=False))
        document=session_audit.pop("evidenceDocument",None)
        if not probe and reports[-1]["status"]=="partial":
            stored=old if reports[-1].get("retained") else obj
            levels=restricted(stored,code,date,r,root,document)
            if levels:
                if document:
                    write(path.parent/"sessions"/path.name,document)
                reports[-1].update(priceLevelsEligible=True,levelBasis=levels["status"],
                                   restriction=levels["reason"],alertEnabled=False)
        if session_audit:
            reports[-1]["sessionAudit"]=session_audit
        print(code,reports[-1]["status"],session_audit.get("status",""),flush=True)
    for result,row in zip(reports,selected):
        result["followUp"]=bool(row.get("followUp"))
    counts={k:sum(r["status"]==k for r in reports) for k in ("reconciled","partial","failed")}
    balanced=sum(r["status"]=="partial" and r.get("sessionAudit",{}).get("status")=="sessions_balanced" for r in reports)
    write(root/"minute-report.json",{"date":date,"probe":probe,"expected":len(selected),**counts,
          "partialWithBalancedSessions":balanced,
          "restrictedExact":sum(r.get("levelBasis")=="restricted_exact" for r in reports),
          "levelsEligible":sum(r["status"]=="reconciled" or r.get("levelBasis")=="restricted_exact"
                               for r in reports),
          "complete":bool(selected) and counts["reconciled"]==len(selected),"results":reports})
    # Persist even an all-failed report so stale success cannot mask an outage.
if __name__=="__main__":main()
