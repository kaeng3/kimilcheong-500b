"""Separate KIS UN history. Never overwrite regular-session observations."""
import argparse
import datetime as dt
import json
import os
import time
from concurrent.futures import ThreadPoolExecutor
from threading import Lock
from pathlib import Path
from collect_leader_minutes import request, read, write
from scan import KST, market_rows, evaluate, THRESHOLD, THRESHOLD_150
from build_box_history import rolling_payload
import re

FIELDS={"open":"stck_oprc","high":"stck_hgpr","low":"stck_lwpr","close":"stck_clpr","volume":"acml_vol","value":"acml_tr_pbmn"}

# Conservative shared limit across workers. KIS real-account official example
# uses 0.05 s minimum; 0.25 s here leaves headroom for the other collectors.
# Every retry shares the same limiter; never relax coverage or price checks.
WORKERS = 4
REQUEST_SPACING = .25

class RateLimiter:
    def __init__(self, spacing=REQUEST_SPACING):
        self.spacing = spacing
        self.next_start = 0.0
        self.lock = Lock()

    def wait(self):
        with self.lock:
            delay = self.next_start - time.monotonic()
            if delay > 0:
                time.sleep(delay)
            self.next_start = time.monotonic() + self.spacing

DEFAULT_LIMITER = RateLimiter()

def fetch_days(headers,code,start,end,limiter=DEFAULT_LIMITER):
    for attempt in range(3):
        if attempt:
            time.sleep(2*attempt)
        limiter.wait()
        try:
            j=request("/uapi/domestic-stock/v1/quotations/inquire-daily-itemchartprice",headers,{"FID_COND_MRKT_DIV_CODE":"UN","FID_INPUT_ISCD":code,"FID_INPUT_DATE_1":start.strftime("%Y%m%d"),"FID_INPUT_DATE_2":end.strftime("%Y%m%d"),"FID_PERIOD_DIV_CODE":"D","FID_ORG_ADJ_PRC":"1"})
            if j.get("rt_cd")!="0": raise ValueError("API rejected")
            rows={}
            for r in j.get("output2",[]):
                try:
                    day=dt.datetime.strptime(r["stck_bsop_date"],"%Y%m%d").date()
                    x={k:int(r[v]) for k,v in FIELDS.items()}
                    if start<=day<=end and 0<x["low"]<=min(x["open"],x["close"])<=max(x["open"],x["close"])<=x["high"] and min(x["volume"],x["value"])>=0:
                        rows[day.isoformat()]=x
                except (KeyError,ValueError,TypeError): continue
            return rows
        except Exception:
            if attempt==2: raise
    return {}

def main():
    args=argparse.ArgumentParser()
    args.add_argument("--bootstrap",action="store_true")
    args.add_argument("--date",type=dt.date.fromisoformat)
    a=args.parse_args()
    now=dt.datetime.now(KST)
    target=a.date or now.date()
    if target>now.date() or (target==now.date() and now.hour<20):
        raise RuntimeError("Only after 20:00 KST or historical date")
    listings,errors=market_rows()
    if errors: raise RuntimeError("Incomplete market listing")
    universe={q["itemCode"]:q for q in listings if not re.search(r"스팩|SPAC|X클래스",q["stockName"],re.I)}
    if not universe: raise RuntimeError("Empty universe")
    if not a.date and (now.weekday()>=5 or not any((q.get("localTradedAt") or "")[:10]==target.isoformat() for q in universe.values())):
        print("No confirmed trading date");return
    key=os.environ["KIS_APP_KEY"];secret=os.environ["KIS_APP_SECRET"]
    token=None
    for attempt in range(4):
        try:
            token=request("/oauth2/tokenP",{"content-type":"application/json"},body={"grant_type":"client_credentials","appkey":key,"appsecret":secret}).get("access_token")
            if not token: raise RuntimeError("Authentication failed")
            break
        except RuntimeError as exc:
            if attempt==3: raise
            delay=15*2**attempt
            print(f"KIS authentication attempt {attempt+1} failed ({exc}); retry in {delay}s",flush=True)
            time.sleep(delay)
    headers={"authorization":"Bearer "+token,"appkey":key,"appsecret":secret,"tr_id":"FHKST03010100","custtype":"P","content-type":"application/json"}
    root=Path("integrated");hist=root/"box-history";hist.mkdir(parents=True,exist_ok=True)
    rows=[];missing=[];dates={};day=target.isoformat();catalog=[]
    limiter = RateLimiter()
    # Files and result rows belong to exactly one ticker; shared outputs are
    # assembled on the main thread in sorted ticker order.
    def collect_one(item):
        code,q=item
        path=hist/(code+".json")
        old=read(path) if path.exists() else {}
        oldrows=old.get("raw",{})
        if old.get('date','')>day: raise RuntimeError('Historical collection must not overwrite newer snapshot')
        try:
            incoming=fetch_days(headers,code,target-dt.timedelta(days=160 if a.bootstrap or len(oldrows)<120 else 14),target,limiter)
            if a.bootstrap or len(oldrows)<120:
                # KIS endpoint returns up to 100 daily bars per request. Page by oldest date.
                for _ in range(4):
                    if len({**oldrows,**incoming})>=125 or not incoming:break
                    end=dt.date.fromisoformat(min(incoming))-dt.timedelta(days=1)
                    more=fetch_days(headers,code,end-dt.timedelta(days=160),end,limiter)
                    if not more:break
                    incoming.update(more)
            if day not in incoming:raise ValueError("No target daily bar")
            merged={k:v for k,v in {**oldrows,**incoming}.items() if k<=day}
            days=sorted(merged)[-125:]
            raw={k:merged[k] for k in days}
            payload=rolling_payload([[k,*[raw[k][f] for f in ("open","high","low","close","volume")]] for k in days])
            payload.update(raw=raw,source="KIS UN unadjusted daily",date=day)
            write(path,payload)
            x=raw[day]
            row=None
            if x["value"]>=THRESHOLD_150:
                row=dict(code=code,name=q["stockName"],market=q["market"],date=day,**x,bars=payload["bars"])
                if len(days)>1:row.update(previous_close=raw[days[-2]]["close"],previous_date=days[-2])
                row=evaluate(row)
            return code,q["stockName"],day,row,None
        except Exception as exc:
            return code,q["stockName"],old.get("date"),None,type(exc).__name__

    # Stable order is retained despite overlapping read-only API requests.
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        for i,(code,name,observed,row,error) in enumerate(pool.map(collect_one,sorted(universe.items())),1):
            catalog.append([code,name])
            dates[code]=observed
            if error:
                missing.append({"code":code,"name":name,"reason":error})
            if row is not None:
                rows.append(row)
            if i%100==0:print(f"{i}/{len(universe)}",flush=True)
    valid=len(universe)-len(missing)
    if valid/len(universe)<.98: raise RuntimeError("Coverage below 98%; existing published snapshot retained")
    asof=dt.datetime.now(KST).isoformat()
    common=dict(date=day,as_of=asof,source="한국투자증권 UN 일봉",basis="통합시장 마감 후 조회 · 미수정주가 · 마지막 체결 시각 미검증",provisional=False,complete=not missing,universe=len(universe),stale=len(missing),errors=[f"{len(missing)}종목 일봉 미확보"] if missing else [])
    high=sorted([r for r in rows if r["value"]>=THRESHOLD],key=lambda r:-r["value"])
    mid=sorted([r for r in rows if THRESHOLD_150<=r["value"]<THRESHOLD],key=lambda r:-r["value"])
    write(root/"latest.json",dict(common,rows=high,candidates=len(high)))
    write(root/"150b.json",dict(common,rows=mid,unresolved=sum(r["status"]=="unresolved" for r in mid)))
    write(root/"update-status.json",dict(ok=True,attempted_at=asof))
    write(hist/"index.json",dict(date=day,checked_at=asof,stocks=catalog,current=valid,available=sum(bool(v) for v in dates.values()),exceptions={k:{"date":v} for k,v in dates.items() if v!=day}))
    write(root/"coverage.json",dict(date=day,valid=valid,universe=len(universe),missing=missing,history120=sum(len(read(hist/(c+".json")).get("bars",[]))>=120 for c in dates if (hist/(c+".json")).exists())))
if __name__=="__main__":main()

