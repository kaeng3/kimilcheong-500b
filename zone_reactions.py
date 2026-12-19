"""Replay previously published zone definitions against later verified sessions."""
from collections import Counter


def side(price, zone):
    return 1 if price > zone["high"] else -1 if price < zone["low"] else 0


def reaction(zone, bars):
    # A gap is not a trade. Use the opening side for a gap into the new
    # session and require an actual range overlap before counting a visit.
    result = {k:zone[k] for k in ("price","low","high","dates","value","estimated")}
    result.update(touches=0, first=None, role=None, outcome="untouched",
                  breakout=None, retest=None, retestOutcome=None, close=bars[-1]["close"])
    previous = None
    touching = False
    for bar in bars:
        opening = side(bar["open"],zone)
        end = side(bar["close"],zone)
        hit = bar["high"] >= zone["low"] and bar["low"] <= zone["high"]
        if hit and not touching:
            result["touches"] += 1
            if not result["first"]:
                result["first"] = bar["time"]
                # The first print inside a zone has no known approach direction.
                origin = opening or previous
                result["role"] = "support" if origin == 1 else "resistance" if origin == -1 else None
            if result["breakout"] and not result["retest"] and previous == 1 and opening >= 0:
                result["retest"] = bar["time"]
        if hit and result["role"]=="resistance" and not result["breakout"] and end==1 and (opening or previous)!=1:
            result["breakout"] = bar["time"]
        touching,previous=hit,end
    if not result["first"]:
        return result
    final=side(result["close"],zone)
    result["outcome"]="pending"
    if final and result["role"]:
        if result["role"]=="support":
            result["outcome"]="held" if final==1 else "lost"
        elif final==-1:
            result["outcome"]="rejected"
        elif result["breakout"]:
            result["outcome"]="broken"
    if result["retest"]:
        result["retestOutcome"]={1:"held",0:"pending",-1:"lost"}[final]
    return result


def summarize(rows):
    counts=Counter(r["outcome"] for r in rows)
    def rate(passed, failed):
        n=counts[passed]+counts[failed]
        return dict(success=counts[passed], decided=n,
                    pct=round(100*counts[passed]/n,1) if n else None)
    return dict(touched=len(rows)-counts["untouched"], pending=counts["pending"],
                untouched=counts["untouched"], support=rate("held","lost"),
                resistance=rate("rejected","broken"))


def replay(sessions, first_date, as_of, make_zones):
    """sessions includes unverified dates as None to preserve the source window."""
    sessions=sorted(((d,obj) for d,obj in sessions if d<=as_of),key=lambda row:row[0])
    days=[]
    for i in range(max(1,len(sessions)-20),len(sessions)):
        day,obj=sessions[i]
        if not first_date or day<=first_date or not obj:
            continue
        prior=[s for s in sessions[max(0,i-20):i] if s[1] and s[0]>=first_date]
        if not prior:
            continue
        zones=make_zones(prior,{})["zones"]
        bars=[b for b in obj["bars"] if b["volume"]>0]
        if not zones or not bars:
            continue
        rows=[reaction(z,bars) for z in zones]
        days.append(dict(date=day,basis=prior[-1][0],rows=rows,summary=summarize(rows)))
    return dict(asOf=as_of,days=days[::-1],summary=summarize([r for d in days for r in d["rows"]]))
