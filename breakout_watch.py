"""End-of-day research screen. Inputs must already be reconciled by market."""
from statistics import median


def pullback(row, archive):
    """Worst low in the three consecutive traded buckets after first contact."""
    bars = archive["bars"]
    i = next((i for i,b in enumerate(bars) if b["time"] == row["first"]), None)
    if i is None or i+3 >= len(bars):
        return None
    def minutes(b):
        return int(b["time"][:2])*60 + int(b["time"][2:4])
    following = bars[i+1:i+4]
    if any(b["volume"] <= 0 or minutes(b) != minutes(bars[i])+5*j
           for j,b in enumerate(following,1)):
        return None
    return max(0, (row["high"]-min(b["low"] for b in following))*100/row["high"])


def screen(selected, date, calendar, daily, sessions, report):
    days = sorted({d for d in calendar if selected and selected < d <= date})
    window = days[-5:]
    checks = dict(volume=None, range=None, resistance=None, absorption=None)
    out = dict(ready=False, alertEnabled=False, checks=checks, observed=len(days),
               status="선정 대기", contacts=[])
    if not selected or selected > date:
        return out
    if selected == date:
        out["status"]="선정 당일"
        return out
    archives = dict(sessions)
    if (not window or window[-1]!=date or report["asOf"]!=date or not daily.get(selected)
            or any(not daily.get(d) or not archives.get(d) for d in window)):
        out["status"]="대사 자료 부족"
        return out
    base, current = daily[selected], daily[date]
    close = current["close"]
    if len(window)==5:
        ratio = median(daily[d]["volume"] for d in window)/base["volume"]
        spread = max(daily[d]["high"] for d in window)/min(daily[d]["low"] for d in window)-1
        checks.update(volume=ratio<=.60, range=spread<=.10+1e-12)
        out.update(medianVolumePct=round(100*ratio,2),rangePct=round(100*spread,2))
    history = {x["date"]:x["rows"] for x in report["days"]
               if x["date"] in window and x["basis"] < x["date"]}
    # Closest overhead zone only. A farther level must not mask a nearer obstacle.
    zones = [z for z in history.get(date,[]) if z["high"]>close]
    target = min(zones,key=lambda z:z["high"],default=None)
    if target:
        distance = (target["high"]/close-1)*100
        out.update(low=target["low"],high=target["high"],distancePct=round(distance,2))
        for d in window:
            # At most one contemporaneous observation per date, using that day's
            # pre-existing zone. Require overlapping bands and similar centers.
            matches=[r for r in history.get(d,[]) if
                     max(r["low"],target["low"])<=min(r["high"],target["high"])
                     and abs(r["price"]-target["price"])*1000<=target["price"]*3]
            if daily[d]["close"]>target["high"]:
                out["contacts"].clear()
                continue
            if not matches:
                continue
            r=min(matches,key=lambda r:abs(target["price"]-r["price"]))
            if r["breakout"] or r["outcome"]=="broken":
                out["contacts"].clear()
                continue
            if r["role"]!="resistance" or not r["first"]:
                continue
            drop=pullback(r,archives[d])
            out["contacts"].append(dict(date=d, time=r["first"],price=r["price"],
                close=daily[d]["close"],dropPct=None if drop is None else round(drop,2)))
        checks["resistance"]=distance<=5+1e-10 and len(out["contacts"])>=2
        if len(out["contacts"])>=2:
            a,b=out["contacts"][-2:]
            if a["dropPct"] is not None and b["dropPct"] is not None:
                checks["absorption"]=b["dropPct"]<a["dropPct"] and b["close"]>a["close"]
    else:
        checks["resistance"]=False
    if len(window)<5:
        out["status"]=f"관찰 {len(window)}/5일"
    elif close<base["close"]:
        out["status"]="선정일 종가 하회"
    elif all(checks.values()):
        out.update(ready=True,status="돌파 준비")
    else:
        out["status"]="조건 미충족"
    return out
