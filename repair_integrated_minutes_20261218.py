"""One-time, branch-only repair. Refuses to touch the four reconciled archives."""
import hashlib
import os
from pathlib import Path
from collect_leader_minutes import request, collect, aggregate, read, write
from minute_quality import usable

DATE="2026-12-18"
TARGETS=("115440","471800","012210","493410","0015S0","056360","049480","046120")
PROTECTED=("032190","456160","458870","397030")
ROOT=Path("integrated")

def path(code): return ROOT/"intraday"/code/(DATE+".json")
def digest(code): return hashlib.sha256(path(code).read_bytes()).hexdigest()
def daily(code):
    hist=read(ROOT/"box-history"/(code+".json"))
    if not hist.get("source","").startswith("KIS UN"):
        raise RuntimeError("Wrong daily source: "+code)
    return hist["raw"][DATE]

def run():
    report=read(ROOT/"minute-report.json")
    if report.get("date")!=DATE or report.get("probe") is not False:
        raise RuntimeError("Unexpected minute report date or probe")
    entries={r["code"]:r for r in report["results"]}
    if set(entries)!=set(TARGETS+PROTECTED) or len(report["results"])!=12:
        raise RuntimeError("Unexpected report universe")
    days={code:daily(code) for code in TARGETS+PROTECTED}
    before={code:digest(code) for code in PROTECTED}
    for code in PROTECTED:
        if not usable(read(path(code)),code,DATE,days[code]):
            raise RuntimeError("Protected archive is not valid: "+code)
    pending=[code for code in TARGETS if not usable(read(path(code)),code,DATE,days[code])]
    if pending:
        key=os.environ["KIS_APP_KEY"];secret=os.environ["KIS_APP_SECRET"]
        token=request("/oauth2/tokenP",{"content-type":"application/json"},body={"grant_type":"client_credentials","appkey":key,"appsecret":secret}).get("access_token")
        if not token:raise RuntimeError("Authentication failed")
        headers={"authorization":"Bearer "+token,"appkey":key,"appsecret":secret,"tr_id":"FHKST03010230","custtype":"P","content-type":"application/json"}
        for code in pending:
            diag={}
            try:
                minutes=collect(headers,code,DATE.replace("-",""),market="UN",start=480,end=1200,diagnostics=diag,past_data="Y")
                if not minutes: raise RuntimeError("No minute rows")
                bars=aggregate(minutes,start=480); d=days[code]
                coverage={"minutes":len(minutes),"first":minutes[0]["time"],"last":minutes[-1]["time"],
                          "volumeRatio":sum(b["volume"] for b in bars)/d["volume"],
                          "valueRatio":sum(b["value"] for b in bars)/d["value"],
                          "closeMatches":minutes[-1]["close"]==d["close"],
                          "estimatedMinutes":sum(b["estimatedMinutes"] for b in bars)}
                candidate={"code":code,"date":DATE,"source":"KIS UN minute, requested 08:00–20:00","status":"reconciled",
                           "coverage":coverage,"bars":bars,"close":d["close"],"probe":False,"diagnostics":diag,
                           "alertEnabled":False,"priceLevelsEligible":True}
                if usable(candidate,code,DATE,d):
                    write(path(code),candidate)
                    entries[code]={k:v for k,v in candidate.items() if k!="bars"}
                else:
                    entries[code]={**entries[code],"status":"partial","repairAttempt":{"coverage":coverage,"diagnostics":diag},"priceLevelsEligible":False,"alertEnabled":False}
                print(code,entries[code]["status"],coverage,flush=True)
            except Exception as exc:
                entries[code]={**entries[code],"status":"partial","repairAttempt":{"error":type(exc).__name__,"diagnostics":diag},"priceLevelsEligible":False,"alertEnabled":False}
                print(code,"repair failed",type(exc).__name__,flush=True)
    assert before=={code:digest(code) for code in PROTECTED}, "Protected archives changed"
    valid={code:usable(read(path(code)),code,DATE,days[code]) for code in TARGETS+PROTECTED}
    assert all(valid[code] for code in PROTECTED)
    report.update(expected=12,reconciled=sum(valid.values()),partial=12-sum(valid.values()),failed=0,complete=all(valid.values()),
                  repair={"requested":list(TARGETS),"attempted":pending,"protected":before,"verified":valid})
    report["results"]=[entries[r["code"]] for r in report["results"]]
    write(ROOT/"minute-report.json",report)
    print("VERIFIED:",valid,flush=True)
    return report["complete"]

if __name__=="__main__":
    raise SystemExit(0 if run() else 2)
