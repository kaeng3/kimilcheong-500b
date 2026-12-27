"""Supplement incomplete UN sessions with separately queried J and NX trades."""
import time
from collections import defaultdict
from collect_leader_minutes import request,clock
from minute_quality import minute_index,usable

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


def fallback(headers,day,code,daily,*,session_audit=None):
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
    # The old UN source gate deliberately excludes regular-only J sessions.
    # Keep a separate audit, even if the caller retains a prior partial file.
    if (session_audit is not None and obj["status"] == "partial"
            and not markets["NX"] and parts["regular"] == len(markets["J"])
            and coverage["first"] == "090000" and coverage["last"] == "153000"
            and all(s["matches"].values()) and s["volume"] < daily["volume"]):
        from close_sessions import evidence, reconcile
        try:
            proof = evidence(headers, code, day, daily)
            session_audit.update(reconcile(code, day, daily, markets["J"], proof))
        except (ValueError, KeyError, TypeError, IndexError, RuntimeError) as exc:
            session_audit.update(status="unverified", priceLevelsEligible=False, alertEnabled=False,
                                 reason=str(exc) if type(exc) is ValueError else type(exc).__name__)
    return obj
