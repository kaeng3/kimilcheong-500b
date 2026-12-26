"""Read-only KIS minute probe for 2026-12-24. Does not save or publish candles."""
import argparse
import datetime as dt
import getpass
import json
import os
from pathlib import Path
import sys

import re
import math
import time
import urllib.request
import urllib.parse
from collections import defaultdict

# From minute_quality.py (390f485d + proposed patch)
def minute_index(t):
    if not isinstance(t, str) or not re.fullmatch(r"[0-9]{6}", t):
        return None
    h, m, s = int(t[:2]), int(t[2:4]), int(t[4:])
    return h*60+m if h<24 and m<60 and s==0 else None

def integer(v, minimum=0):
    return type(v) is int and minimum <= v <= 9007199254740991

def usable(obj, code, date, daily):
    """Recompute totals against independent same-day UN daily data; no trusted flags alone."""
    if not isinstance(obj, dict) or not isinstance(daily, dict): return False
    c, bars = obj.get("coverage"), obj.get("bars")
    if not isinstance(c, dict) or not isinstance(bars,list) or not bars: return False
    if not (obj.get("code")==code and obj.get("date")==date
        and isinstance(obj.get("source"),str) and (obj["source"].startswith("KIS UN") or (obj["source"]=="KIS J+NX / UN daily reconciliation" and integer((obj.get("venueMinutes") or {}).get("NX"),1)) or (obj["source"]=="KIS J extended / UN daily reconciliation" and any(isinstance(b,dict) and (minute_index(b.get("time")) or 0)>=960 for b in bars)))
        and obj.get("probe") is False and obj.get("status")=="reconciled"
        and c.get("closeMatches") is True
        and all(integer(daily.get(k),1) for k in ("close","volume","value"))
        and obj.get("close")==daily["close"]): return False
    n, first, last = c.get("minutes"), minute_index(c.get("first")), minute_index(c.get("last"))
    if not (integer(n,5) and first is not None and last is not None and 480<=first<=last<=1200 and n<=last-first+1): return False
    volume=value=count=estimated=0
    prev=-1
    for b in bars:
        if not isinstance(b,dict): return False
        t=minute_index(b.get("time"))
        if t is None or t%5 or t<=prev or not first//5*5<=t<=last//5*5: return False
        if not all(integer(b.get(k),1) for k in ("open","high","low","close","minutes")): return False
        if not all(integer(b.get(k)) for k in ("volume","value","estimatedMinutes")): return False
        if not (b["low"]<=min(b["open"],b["close"])<=max(b["open"],b["close"])<=b["high"]
                and b["low"]*b["volume"]<=b["value"]<=b["high"]*b["volume"]
                and b["estimatedMinutes"]<=b["minutes"]<=min(t+4,last)-max(t,first)+1): return False
        prev=t; volume+=b["volume"]; value+=b["value"]; count+=b["minutes"]; estimated+=b["estimatedMinutes"]
    if not (minute_index(bars[0]["time"])==first//5*5 and prev==last//5*5 and bars[-1]["close"]==daily["close"] and count==n and c.get("estimatedMinutes")==estimated): return False
    if bars[0]["open"]!=daily.get("open") or max(b["high"] for b in bars)!=daily.get("high") or min(b["low"] for b in bars)!=daily.get("low"): return False
    for k,total,denom,tol in (("volumeRatio",volume,daily["volume"],.005),("valueRatio",value,daily["value"],.01)):
        ratio=c.get(k)
        if not (type(ratio) in (int,float) and math.isfinite(ratio) and abs(ratio-1)<=tol and abs(total/denom-1)<=tol and abs(ratio-total/denom)<=1e-9): return False
    return True

# From collect_leader_minutes.py (390f485d + proposed patch)
BASE="https://openapi.koreainvestment.com:9443"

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

HISTORY_LIMIT = 32

HISTORY_SECONDS = 30

def collect(headers,code,day,market="J",start=540,end=930,diagnostics=None,past_data="N",*,recovery=False):
    # Do not change the regular-market collector as part of the UN-only fix.
    if market!="UN":
        return _collect_regular(headers,code,day,market,start,end)
    if recovery and past_data != "Y":
        raise ValueError("UN recovery requires history mode")
    # Independent history pass. On empty pages try the close, pre-auction
    # and earlier windows. Never advance or repeat a successful cursor.
    anchors = (930, 919, *range(900, 480, -30), start)
    deadline = time.monotonic() + HISTORY_SECONDS if recovery else None
    fields = ("stck_oprc","stck_hgpr","stck_lwpr","stck_prpr","cntg_vol")
    rows={}; cursor=end
    calls=0; trace=[]; stop="page_limit"; empty_steps=0
    # Retry the same cursor before a bounded backward search. Never invent missing rows.
    for _ in range(HISTORY_LIMIT if recovery else 160):
        if recovery and time.monotonic() + .55 >= deadline:
            stop = "time_limit"
            break
        page={}
        conflict = False
        for attempt in range(1 if recovery else 3):
            time.sleep(.55 if attempt==0 else 2**attempt)
            calls+=1; raw=[]; error=None
            try:
                j=request("/uapi/domestic-stock/v1/quotations/inquire-time-dailychartprice",headers,{"FID_COND_MRKT_DIV_CODE":market,"FID_INPUT_ISCD":code,"FID_INPUT_HOUR_1":clock(cursor),"FID_INPUT_DATE_1":day,"FID_PW_DATA_INCU_YN":past_data,"FID_FAKE_TICK_INCU_YN":""})
                if not isinstance(j,dict) or j.get("rt_cd")!="0": raise RuntimeError("minute API rejected request")
                if not isinstance(j.get("output2"),list): raise ValueError("invalid page")
                raw=j["output2"]
                for r in raw:
                    if not isinstance(r,dict): continue
                    t=r.get("stck_cntg_hour"); m=minute_index(t)
                    if r.get("stck_bsop_date")!=day or m is None or not start<=m<=end: continue
                    if m > cursor and not (recovery and t in rows): continue
                    try:
                        if recovery and not all(str(r[k]).isascii() and str(r[k]).isdigit() for k in fields):
                            continue
                        o,h,l,c,v=(int(r[k]) for k in fields)
                        if not (0<l<=min(o,c)<=max(o,c)<=h and v>=0): continue
                        if recovery and v == 0: continue
                        a=r.get("acml_tr_pbmn")
                        row={"time":t,"open":o,"high":h,"low":l,"close":c,"volume":v,"cumulativeValue":int(a) if a and str(a).isdigit() else None}
                        if recovery and (t in rows or t in page):
                            if rows.get(t, page.get(t)) != row:
                                conflict = True
                                break
                            continue
                        page[t]=row
                    except (KeyError,ValueError,TypeError): continue
            except (RuntimeError,ValueError,TypeError) as exc:
                page={};error=type(exc).__name__
            trace.append({"cursor":clock(cursor),"returned":len(raw),"accepted":len(page),"attempt":attempt+1,"error":error})
            if page: break
        if recovery and (error or conflict):
            rows.clear()
            stop = "request_error" if error else "conflict"
            break
        if not page:
            if recovery:
                earlier = next((m for m in anchors if start <= m < cursor), None)
                if earlier is None:
                    stop = "anchors_exhausted"
                    break
                cursor = earlier
                continue
            if market=="UN" and cursor>start and empty_steps<3:
                empty_steps+=1; cursor=max(start,cursor-5); continue
            stop="no_progress"; break
        empty_steps=0; rows.update(page)
        oldest=minute(min(page))
        if oldest<=start:
            stop="start_reached"; break
        # A 20:00 lookup can return just the close. Query 15:30 itself once
        # before crossing the auction gap. Overlap is checked above.
        if recovery and cursor > 930 and oldest == 930 and len(page) == 1:
            cursor = 930
        else:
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

# From venue_minutes.py (390f485d + proposed patch)
def query(headers,day,code,venue):
    if venue not in ('J','NX'): raise ValueError('invalid venue')
    rows={};trace=[];errors=[]
    # Anchor windows independently, including the close and both extended sessions.
    cursor=1200
    for _ in range(60):
        time.sleep(.36)
        params=dict(FID_COND_MRKT_DIV_CODE=venue,FID_INPUT_ISCD=code,FID_INPUT_HOUR_1=clock(cursor),
                    FID_INPUT_DATE_1=day.replace("-",""),FID_PW_DATA_INCU_YN="N",FID_FAKE_TICK_INCU_YN="")
        for attempt in range(3):
            try:
                resp=request("/uapi/domestic-stock/v1/quotations/inquire-time-dailychartprice",headers,params)
                if resp.get("rt_cd")!="0":raise RuntimeError("request rejected")
                raw=resp.get("output2") or []
                if not isinstance(raw,list):raise ValueError("payload")
                break
            except (RuntimeError,ValueError):
                if attempt==2:raise
                time.sleep(2)
        accepted=[]
        for r in raw:
            t=r.get("stck_cntg_hour");m=minute_index(t)
            if r.get("stck_bsop_date")!=params["FID_INPUT_DATE_1"] or m is None or not 480<=m<=cursor:continue
            try:
                o,h,l,c,v=[int(r[k]) for k in ("stck_oprc","stck_hgpr","stck_lwpr","stck_prpr","cntg_vol")]
                if v==0:continue
                if v<0 or not 0<l<=min(o,c)<=max(o,c)<=h:raise ValueError()
                a=r.get('acml_tr_pbmn')
                row=(o,h,l,c,v,int(a) if str(a).isdigit() else None)
                if t in rows and rows[t]!=row:raise ValueError()
                rows[t]=row;accepted.append(m)
            except (ValueError,KeyError,TypeError):errors.append(t)
        trace.append([clock(cursor),len(raw),len(accepted)])
        if cursor==480 or (accepted and min(accepted)==480):break
        # Probe each market even if no response at the last trade, including 15:30.
        nxt=max([i for i in (1199,1139,1079,1019,960,959,930,870,810,750,690,630,570,540,520,480) if i<cursor])
        cursor=min(accepted)-1 if accepted else nxt
    else:errors.append("page_limit")
    return rows,trace,errors

def session(t):
    m=minute_index(t)
    if 510<=m<520:return "preClose"
    if 540<=m<=930:return "regular"
    if 940<=m<960:return "postClose"
    if 960<=m<=1200:return "after"
    return "other"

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

def fallback(headers,day,code,daily):
    markets={}; traces={}
    for venue in ("J","NX"):
        rows,traces[venue],errors=query(headers,day,code,venue)
        if errors: raise ValueError("invalid venue rows")
        markets[venue]=rows
    # A venue's cumulative turnover must be differenced before combining.
    rows,s=combine(markets,daily)
    if not rows or s["ambiguous"]:
        raise ValueError("empty or unordered venue data")
    buckets=defaultdict(list)
    for row in rows:
        buckets[clock(minute_index(row["time"])//5*5)].append(row)
    bars=[dict(time=t,open=v[0]["open"],close=v[-1]["close"],
               high=max(x["high"] for x in v),low=min(x["low"] for x in v),
               volume=sum(x["volume"] for x in v),value=sum(x["value"] for x in v),
               estimatedMinutes=sum(x["estimated"] for x in v),minutes=len(v)) for t,v in buckets.items()]
    parts={k:sum(session(t)==k for t in markets["J"]) for k in ("preClose","regular","postClose","after","other")}
    coverage=dict(minutes=len(rows),first=rows[0]["time"],last=rows[-1]["time"],
                  estimatedMinutes=s["estimated"],closeMatches=s["matches"]["close"],
                  volumeRatio=s["volumeRatio"],valueRatio=s["valueRatio"])
    source="KIS J+NX / UN daily reconciliation" if markets["NX"] else "KIS J extended / UN daily reconciliation"
    ok=s["dailyMatched"] and parts["regular"]>0 and not parts["other"] and (parts["after"]>0 or bool(markets["NX"]))
    obj=dict(code=code,date=day,source=source,venueMinutes={"J":parts,"NX":len(markets["NX"])},
             probe=False,close=daily["close"],coverage=coverage,bars=bars,alertEnabled=False,
             status="reconciled" if ok else "partial",diagnostics={"venues":traces})
    obj["priceLevelsEligible"]=usable(obj,code,day,daily)
    if not obj["priceLevelsEligible"]:obj["status"]="partial"
    return obj

# From collect_integrated_minutes.py (390f485d + proposed patch)
def un_candidate(minutes, daily, date, probe, diagnostics):
    bars = aggregate(minutes, start=480)
    coverage = dict(
        minutes=len(minutes), first=minutes[0]["time"], last=minutes[-1]["time"],
        volumeRatio=sum(b["volume"] for b in bars) / daily["volume"],
        valueRatio=sum(b["value"] for b in bars) / daily["value"],
        closeMatches=minutes[-1]["close"] == daily["close"],
        estimatedMinutes=sum(b["estimatedMinutes"] for b in bars),
    )
    obj = dict(code=daily["code"], date=date, source="KIS UN minute, requested 08:00–20:00",
               status="reconciled", coverage=coverage, bars=bars, close=daily["close"],
               probe=probe, diagnostics=diagnostics, alertEnabled=False)
    obj["priceLevelsEligible"] = usable(obj, daily["code"], date, daily)
    if not obj["priceLevelsEligible"]:
        obj["status"] = "partial"
    return obj

def close_only_stall(minutes, diagnostics):
    # A real 15:30 print followed exclusively by successful, empty responses.
    pages = diagnostics.get("pages", [])
    return (len(minutes) == 1 and minutes[0]["time"] == "153000"
            and diagnostics.get("pastData") == "N" and diagnostics.get("stop") == "no_progress"
            and len(pages) > 1 and pages[0]["accepted"] == 1
            and all(p["returned"] == 0 and p["error"] is None for p in pages[1:]))

def recover_close(headers, daily, date, original, diagnostics):
    # Do not splice N, Y and venue bars. Only an independently verified
    # UN history series can displace the best existing candidate.
    history = diagnostics["history"] = {}
    rows = collect(headers, daily["code"], date.replace("-", ""), market="UN",
                   start=480, end=1200, diagnostics=history, past_data="Y", recovery=True)
    if history.get("stop") not in ("start_reached", "anchors_exhausted"):
        history["result"] = "incomplete_search"
        return None
    close = next((r for r in rows if r["time"] == original["time"]), None)
    if not close or any(close[k] != original[k] for k in ("open", "high", "low", "close", "volume")):
        history["result"] = "missing_or_conflicting_close"
        return None
    candidate = un_candidate(rows, daily, date, False, diagnostics)
    history["coverage"] = candidate["coverage"]
    history["result"] = candidate["status"]
    if candidate["priceLevelsEligible"]:
        # Report the winning series first. Preserve the unsuccessful N pass separately.
        candidate["diagnostics"] = dict(history, initialUN={
            k: v for k, v in diagnostics.items() if k != "history"
        })
        return candidate
    return None

DATE = "2026-12-24"
DAY = "20261224"
DAILY = {
    "263860": {
        "open": 64100,
        "high": 78400,
        "low": 62600,
        "close": 75000,
        "volume": 2586866,
        "value": 188432076550
    },
    "136540": {
        "open": 25600,
        "high": 27100,
        "low": 25600,
        "close": 27100,
        "volume": 332498,
        "value": 8924798650
    },
    "0147B0": {
        "open": 16910,
        "high": 18250,
        "low": 16660,
        "close": 17600,
        "volume": 272854,
        "value": 4778812175
    },
    "032190": {
        "open": 22500,
        "high": 23600,
        "low": 22500,
        "close": 23350,
        "volume": 333611,
        "value": 7718396700
    },
    "0015S0": {
        "open": 10410,
        "high": 10840,
        "low": 10410,
        "close": 10460,
        "volume": 192743,
        "value": 2043940270
    }
}


def credentials():
    key, secret = os.getenv('KIS_APP_KEY'), os.getenv('KIS_APP_SECRET')
    if not (key and secret) and sys.stdin.isatty():
        key = key or getpass.getpass('KIS APP KEY (hidden): ')
        secret = secret or getpass.getpass('KIS APP SECRET (hidden): ')
    if not key or not secret:
        raise RuntimeError("credentials unavailable")
    token = request('/oauth2/tokenP', {'content-type': 'application/json'},
                    body=dict(grant_type='client_credentials', appkey=key, appsecret=secret)).get('access_token')
    if not token:
        raise RuntimeError("authentication failed")
    return dict(authorization='Bearer '+token, appkey=key, appsecret=secret,
                tr_id='FHKST03010230', custtype='P', **{'content-type': 'application/json'})


def check_one(headers, code, raw):
    daily = dict(raw, code=code, date=DATE)
    trace = {}
    minutes = collect(headers, code, DAY, market='UN', start=480, end=1200, diagnostics=trace)
    result = dict(code=code, status="partial", primary=trace, winner=None)
    if minutes:
        obj = un_candidate(minutes, daily, DATE, False, trace)
        result["primaryCoverage"] = obj["coverage"]
        if usable(obj, code, DATE, daily):
            return dict(result, winner="UN-N", status="reconciled")
    try:
        obj = fallback(headers, DATE, code, daily)
        result["venues"] = {k: obj[k] for k in ("coverage", "venueMinutes", "status", "diagnostics")}
        if usable(obj, code, DATE, daily):
            return dict(result, winner="venue", status="reconciled")
    except Exception as exc:
        result["venueError"] = type(exc).__name__
    if close_only_stall(minutes, trace):
        candidate = recover_close(headers, daily, DATE, minutes[0], trace)
        if usable(candidate, code, DATE, daily):
            return dict(result, winner="UN-Y", status="reconciled")
    elif not minutes and 'venueError' in result:
        result["status"] = "failed"
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--live', action='store_true', help='Run read-only queries against KIS.')
    parser.add_argument('--stdout', action='store_true', help='Do not create a local result file.')
    args = parser.parse_args()
    if not args.live:
        print("Offline. Use --live to query KIS. No requests made.")
        return 0
    try:
        headers = credentials()
    except Exception as exc:
        print("KIS authentication unavailable:", type(exc).__name__)
        return 2
    rows = []
    for code, raw in DAILY.items():
        print("Checking", code, flush=True)
        try:
            item = check_one(headers, code, raw)
        except Exception as exc:
            item = dict(code=code, status="failed", error=type(exc).__name__)
        rows.append(item)
        print("KIS_METRICS", json.dumps(item, separators=(",", ":")), flush=True)
        n = item.get("primary", {})
        y = n.get("history", {})
        print(code, item["status"], item.get("winner"), "N:", n.get("stop"), n.get("calls"),
              "Y:", y.get("stop"), y.get("calls"), y.get("result"),
              "coverage:", json.dumps(y.get("coverage", {})), flush=True)
    passed = sum(r["status"] == "reconciled" for r in rows)
    print("Reconciled", passed, "/", len(DAILY), flush=True)
    if not args.stdout:
        now = dt.datetime.now(dt.timezone.utc)
        path = Path("KIS-probe-" + now.strftime("%Y%m%d-%H%M%S-%fZ") + ".json")
        with path.open('x', encoding='utf-8') as f:
            json.dump(dict(date=DATE, measuredUTC=now.isoformat(), expected=len(DAILY),
                           reconciled=passed, results=rows), f, indent=2)
        print("Saved:", path)
    return 0 if passed == len(DAILY) else 1


if __name__ == '__main__':
    raise SystemExit(main())
