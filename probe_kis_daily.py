"""Read-only comparison of dated KIS daily bars; never replaces production prices."""
import datetime as dt
import os
import time
from collect_leader_minutes import ROOT, request, read, write

def integer(row,key):
    return int(row[key])

def daily(headers,code,market,date):
    start=time.monotonic()
    res=request("/uapi/domestic-stock/v1/quotations/inquire-daily-itemchartprice",headers,{"FID_COND_MRKT_DIV_CODE":market,"FID_INPUT_ISCD":code,"FID_INPUT_DATE_1":date,"FID_INPUT_DATE_2":date,"FID_PERIOD_DIV_CODE":"D","FID_ORG_ADJ_PRC":"1"})
    elapsed=round(time.monotonic()-start,3)
    if res.get("rt_cd")!="0":
        return {"status":"rejected","elapsedSeconds":elapsed}
    row=next((r for r in res.get("output2",[]) if r.get("stck_bsop_date")==date),None)
    if not row:
        return {"status":"no_dated_bar","elapsedSeconds":elapsed}
    try:
        out={k:integer(row,v) for k,v in {"open":"stck_oprc","high":"stck_hgpr","low":"stck_lwpr","close":"stck_clpr","volume":"acml_vol","value":"acml_tr_pbmn"}.items()}
        if not 0<out["low"]<=min(out["open"],out["close"])<=max(out["open"],out["close"])<=out["high"] or min(out["value"],out["volume"])<0:
            raise ValueError()
    except (KeyError,ValueError,TypeError):
        return {"status":"invalid_bar","elapsedSeconds":elapsed}
    return {"status":"ok","date":date,**out,"elapsedSeconds":elapsed}

def main():
    market=read(ROOT/"latest.json")
    leaders=read(ROOT/"leaders.json")
    date=dt.date.fromisoformat(market["date"])
    now=dt.datetime.now(dt.timezone(dt.timedelta(hours=9)))
    if date!=now.date() or now.hour<20:
        print("Skip: requires same-day market reference after 20:00 KST")
        return
    key=os.environ["KIS_APP_KEY"];secret=os.environ["KIS_APP_SECRET"]
    token=request("/oauth2/tokenP",{"content-type":"application/json"},body={"grant_type":"client_credentials","appkey":key,"appsecret":secret}).get("access_token")
    if not token: raise RuntimeError("KIS authentication failed")
    headers={"authorization":"Bearer "+token,"appkey":key,"appsecret":secret,"tr_id":"FHKST03010100","custtype":"P","content-type":"application/json"}
    public={r["code"]:r for r in market["rows"] if r.get("date")==date.isoformat() and not r.get("warning")}
    rows=[]
    for leader in leaders["leaders"]:
        code=leader["code"]
        row={"code":code,"name":leader["name"],"markets":{}}
        ref=public.get(code)
        row["publicKRX"]={k:ref.get(k) for k in ("open","high","low","close","volume","value")} if ref else None
        for exchange in ("J","NX","UN"):
            time.sleep(.6)
            try: row["markets"][exchange]=daily(headers,code,exchange,date.strftime("%Y%m%d"))
            except Exception as exc: row["markets"][exchange]={"status":"request_failed","errorType":type(exc).__name__}
        j=row["markets"]["J"]
        row["krxDifferences"]={k:j[k]-row["publicKRX"][k] for k in ("open","high","low","close","volume","value") if isinstance(row["publicKRX"].get(k),int)} if row["publicKRX"] and j["status"]=="ok" else None
        rows.append(row)
    report={"date":date.isoformat(),"asOf":now.isoformat(),"rows":rows,"note":"J/NX/UN 일봉 비교용. 20시 실제 최종 체결 시각 및 시장 세션 포함 범위는 별도 검증 필요. 기존 스캐너 미변경."}
    write(ROOT/"kis-daily-probe.json",report)
    print(json_summary(rows))
    if not any(r["markets"]["J"]["status"]=="ok" for r in rows): raise RuntimeError("No valid KIS KRX bars")
def json_summary(rows):
    import json
    return json.dumps([{"code":r["code"],"markets":{k:v["status"] for k,v in r["markets"].items()}} for r in rows],ensure_ascii=False)
if __name__=="__main__":main()
