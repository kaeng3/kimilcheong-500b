"""Fail-closed quality checks for saved integrated (UN) minute observations."""
import math
import re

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
