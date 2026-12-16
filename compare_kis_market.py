"""Shadow collection: full current equity universe, no production mutation."""
import datetime as dt
import json
import os
import time
from collect_leader_minutes import ROOT, request, read, write
from probe_kis_daily import daily
from scan import market_rows, inspect_stock, evaluate, KST, THRESHOLD_150, THRESHOLD
import re

def main():
    started=time.monotonic()
    now=dt.datetime.now(KST)
    ref=read(ROOT/"latest.json")
    ref150=read(ROOT/"150b.json")
    target=dt.date.fromisoformat(ref["date"])
    if target>now.date() or (target==now.date() and now.hour<20):
        raise RuntimeError("Reference date not yet eligible for end-of-day comparison")
    listings,errors=market_rows()
    quotes={q["itemCode"]:q for q in listings if not re.search(r"스팩|SPAC",q["stockName"],re.I)}
    if not quotes: raise RuntimeError("No equity universe")
    key=os.environ["KIS_APP_KEY"];secret=os.environ["KIS_APP_SECRET"]
    token=request("/oauth2/tokenP",{"content-type":"application/json"},body={"grant_type":"client_credentials","appkey":key,"appsecret":secret}).get("access_token")
    if not token: raise RuntimeError("KIS authentication failed")
    headers={"authorization":"Bearer "+token,"appkey":key,"appsecret":secret,"tr_id":"FHKST03010100","custtype":"P","content-type":"application/json"}
    public={r["code"]:r for r in ref["rows"]+ref150["rows"] if r.get("date")==target.isoformat() and not r.get("warning")}
    rows=[]
    fields=("open","high","low","close","volume","value")
    for i,(code,q) in enumerate(sorted(quotes.items()),1):
        row={"code":code,"name":q["stockName"],"market":q["market"],"markets":{}}
        for exchange in ("J","UN"):
            for attempt in range(2):
                time.sleep(.6 if attempt==0 else 2)
                try:
                    result=daily(headers,code,exchange,target.strftime("%Y%m%d"))
                except Exception as exc:
                    result={"status":"request_failed","errorType":type(exc).__name__}
                if result["status"] not in ("request_failed","rejected"): break
            row["markets"][exchange]=result
        a,b=row["markets"]["J"],row["markets"]["UN"]
        if a["status"]==b["status"]=="ok":
            row["integratedMinusJ"]={k:b[k]-a[k] for k in fields}
        p=public.get(code)
        if p is None and any(x.get("value",0)>=THRESHOLD_150 for x in (a,b)):
            p=inspect_stock(q,target.isoformat())
            if p.get("warning"): p=None
        if p:
            row["publicKRX"]={k:p.get(k) for k in (*fields,"previous_close")}
            row["publicDifferences"]={m:{k:x[k]-p[k] for k in fields if isinstance(p.get(k),int)} for m,x in row["markets"].items() if x["status"]=="ok"}
        for m,x in row["markets"].items():
            if x["status"]!="ok" or not p or not p.get("previous_close"): continue
            verdict=evaluate(dict(x,previous_close=p["previous_close"]))
            # Public previous close is a reference only, not validated integrated previous close.
            x["referenceGates"]=verdict.get("gates")
            x["reference500B"]=verdict["status"]=="match"
            x["reference150B"]=THRESHOLD_150<=x["value"]<THRESHOLD and bool(verdict.get("gates")) and all(verdict["gates"][1:])
        rows.append(row)
        if i%100==0: print(f"{i}/{len(quotes)}",flush=True)
    summary={"universe":len(quotes),"listErrors":errors,"elapsedSeconds":round(time.monotonic()-started,1),"publicCompared":sum("publicKRX" in r for r in rows),"markets":{}}
    for m in ("J","UN"):
        valid=[r for r in rows if r["markets"][m]["status"]=="ok"]
        compared=[r for r in valid if m in r.get("publicDifferences",{})]
        summary["markets"][m]={"valid":len(valid),"failed":len(rows)-len(valid),"publicCompared":len(compared),"closeDifferences":sum(r["publicDifferences"][m].get("close",0)!=0 for r in compared),"valueDifferences":sum(r["publicDifferences"][m].get("value",0)!=0 for r in compared),"reference500B":sum(r["markets"][m].get("reference500B",False) for r in valid),"reference150B":sum(r["markets"][m].get("reference150B",False) for r in valid)}
    report={"date":target.isoformat(),"asOf":dt.datetime.now(KST).isoformat(),"summary":summary,"rows":rows,"note":"J/UN 날짜별 일봉 비교. 공개 정규장 전일 종가를 이용한 참고 조건식이며 통합 전일 종가 검증 전 확정 판정 아님. 최종 체결 시각 미검증. 기존 시세 파일 미변경."}
    write(ROOT/"kis-market-comparison.json",report)
    print(json.dumps(summary,ensure_ascii=False))
    if not summary["markets"]["UN"]["valid"]: raise RuntimeError("No integrated observations")
if __name__=="__main__":main()
