"""Build a market-local watch list without changing daily selection history."""
import json
import re
from pathlib import Path


def tracked(root: Path, date: str):
    current = root / ("leader-selection.json" if root.name == "integrated" else "leaders.json")
    files = sorted((root / "leader-history").glob("????-??-??.json"))
    if current.exists():
        files.append(current)
    result = {}
    for path in files:
        if path != current and path.stem > date:
            continue
        snapshot = json.loads(path.read_text(encoding="utf-8"))
        day = snapshot["date"]
        if path != current and day != path.stem:
            raise ValueError(f"Selection date mismatch: {path}")
        if day > date or snapshot.get("selectionMode") == "automatic":
            continue
        for leader in snapshot["leaders"]:
            code = leader["code"]
            if not re.fullmatch("[0-9A-Z]{6}", code):
                raise ValueError(f"Invalid leader code in {path}")
            if code not in result or day >= result[code]["selectedDate"]:
                result[code] = dict(leader, selectedDate=day)
    return result


def integrated_targets(root, date, detected):
    rows = {r["code"]: r for r in detected}
    for code in tracked(root, date):
        if code in rows:
            continue
        path = root / "box-history" / (code + ".json")
        daily = json.loads(path.read_text(encoding="utf-8")).get("raw", {}).get(date) if path.exists() else None
        rows[code] = dict(daily or {}, code=code, date=date, followUp=True)
    return list(rows.values())


def regular_ok(obj, code, date, reference):
    """Check 09:00–15:19 buckets and closing auction against regular KRX prices."""
    if not isinstance(obj,dict) or not isinstance(reference,dict):
        return False
    if reference.get("code")!=code or reference.get("date")!=date or reference.get("warning"):
        return False
    daily=[date]+[reference.get(k) for k in ("open","high","low","close","volume","value")]
    if not all(type(x) is int and x>0 for x in daily[1:]):
        return False
    if obj.get("code")!=code or obj.get("date")!=date or not str(obj.get("source")).startswith("KIS KRX"):
        return False
    coverage=obj.get("coverage") or {}
    if not isinstance(coverage,dict):
        return False
    bars=obj.get("bars")
    if not isinstance(bars,list) or not all(isinstance(b,dict) for b in bars):
        return False
    times=[f"{m//60:02}{m%60:02}00" for m in range(540,920,5)]+["153000"]
    observed=[b.get("time") for b in bars]
    if len(observed)<5 or any(t not in times for t in observed) or observed!=sorted(set(observed)):
        return False
    if observed[0]!=times[0] or observed[-1]!=times[-1]:
        return False
    if coverage.get("first") not in ("090000","090100","090200","090300","090400") or coverage.get("last")!="153000":
        return False
    for b in bars:
        if not all(type(b.get(k)) is int for k in ("minutes","open","high","low","close","volume","value")):
            return False
        if not (0<b["low"]<=min(b["open"],b["close"])<=max(b["open"],b["close"])<=b["high"]
                and 1<=b["minutes"]<=5 and b["volume"]>=0
                and b["low"]*b["volume"]<=b["value"]<=b["high"]*b["volume"]):
            return False
    if bars[0]["minutes"] > 5-int(coverage["first"][2:4]):
        return False
    if bars[-1]["minutes"]!=1 or sum(b["minutes"] for b in bars)!=coverage.get("minutes"):
        return False
    prices=[bars[0]["open"],max(b["high"] for b in bars),min(b["low"] for b in bars),bars[-1]["close"]]
    return prices==daily[1:5] and obj.get("close")==prices[-1] and sum(b["volume"] for b in bars)==daily[5] and abs(sum(b["value"] for b in bars)/daily[6]-1)<=.01


def verified_today(root, date):
    path=root/"regular-daily"/(date+".json")
    references=json.loads(path.read_text()) if path.exists() else {}
    valid={}
    for code in tracked(root,date):
        archive=root/"intraday"/code/(date+".json")
        if not archive.exists():
            continue
        try:
            obj=json.loads(archive.read_text())
        except (ValueError,OSError):
            continue
        if regular_ok(obj,code,date,references.get(code)):
            valid[code]=obj["close"]
    return valid


if __name__=="__main__":
    import sys
    print(json.dumps(verified_today(Path("."),sys.argv[1])))
