"""Exact, levels-only replay of restricted KRX sessions. Never upgrades UN status."""
import datetime as dt
import json
import re
import sys
from pathlib import Path

from close_sessions import DAILY_KEYS, clock, close_minutes, integer, regular_ok, require


def checked_bars(obj, code, date, daily, item):
    """Check the archived regular buckets independently of any eligibility flag."""
    proof, audit = item["proof"], item["audit"]
    require(item["code"] == code and all(x["code"] == code and x["date"] == date
            for x in (obj, proof, audit)), "identity")
    require(daily.get("code", code) == code and daily.get("date", date) == date
            and not daily.get("warning") and all(integer(daily[k], 1)
            and item["daily"][k] == daily[k] for k in DAILY_KEYS), "daily")
    require(proof["reason"] in ("short_over", "investment_warning")
            and proof["reason"] == audit["reason"] and proof["singlePriceVolume"] == 0
            and audit["status"] == "sessions_balanced" and audit["singlePriceVolume"] == 0
            and audit["volumeGap"] == audit["valueGap"] == 0, "restriction")
    require(obj["source"] == "KIS J extended / UN daily reconciliation"
            and obj["status"] == "partial" and obj["probe"] is False
            and obj["close"] == daily["close"], "source")
    cov = obj["coverage"]
    n = cov["minutes"]
    require(cov["first"] == "090000" and cov["last"] == "153000"
            and cov["closeMatches"] is True and integer(n, 5) and n == audit["regularMinutes"]
            and obj["venueMinutes"] == {"NX": 0, "J": dict(regular=n, preClose=0,
                postClose=0, after=0, other=0)}, "venues")

    previous, close = proof["previous"], daily["close"]
    require(integer(previous, 1) and daily.get("previous_close", previous) == previous
            and dt.datetime.strptime(proof["prior"], "%Y%m%d").date() < dt.date.fromisoformat(date)
            and integer(proof["regularEnd"], 1) and integer(proof["turnover1530"], 1), "boundary")
    pre, p = close_minutes(proof["pre"], "083000", "084000", previous, 0)
    post, end = close_minutes(proof["post"], "154000", "160000", close, proof["regularEnd"])
    require(post and pre == audit["preMinutes"] and post == audit["postMinutes"], "ticks")
    pre_value = p * previous
    q = end - proof["regularEnd"]
    require(end == daily["volume"] and proof["turnover1530"] + q*close == daily["value"],
            "daily_totals")

    bars = [dict(b) for b in obj["bars"]]
    first, last = bars[0], bars[-1]
    if proof["reason"] == "short_over":
        require([b["time"] for b in bars] == [clock(m) for m in range(540, 931, 30)]
                and all(b["minutes"] == 1 for b in bars), "auction_cadence")
    require(all(integer(b["volume"], 1) and integer(b["value"], 1)
                and integer(b["estimatedMinutes"]) for b in bars), "invalid_bucket")
    require(cov["estimatedMinutes"] == sum(b["estimatedMinutes"] for b in bars)
            == first["estimatedMinutes"] <= 1, "estimates")
    for key in ("volume", "value"):
        require(abs(cov[key+"Ratio"] - sum(b[key] for b in bars)/daily[key]) <= 1e-9, "coverage")

    o, h, l, c, v, total = item["firstRegularMinute"]
    require(all(integer(x, 1) for x in (o,h,l,c,v,total)) and first["open"] == o
            and first["low"] <= l <= min(o,c) <= max(o,c) <= h <= first["high"]
            and l*v <= total-pre_value <= h*v and v <= first["volume"], "opening")
    # combine() used the first cumulative turnover if in range. Otherwise
    # only a single-price opening print can be proven exact from its quantity.
    if first["estimatedMinutes"]:
        require(l == h and first["minutes"] == 1 and total-pre_value == first["value"]
                and not l*v <= total <= h*v, "unproven_estimate")
        first["estimatedMinutes"] = 0
        removed = 0
    else:
        require(l*v <= total <= h*v, "opening_counter")
        removed = pre_value
        first["value"] -= removed
    require(removed == item["firstBucketPreOpenValueRemoved"], "opening_adjustment")
    residual = first["volume"] - v
    require(first["low"]*residual <= first["value"]-(total-pre_value) <= first["high"]*residual
            and (first["minutes"] != 1 or (residual == 0 and first["close"] == c
            and first["high"] == h and first["low"] == l)), "opening_bucket")
    require([last[k] for k in DAILY_KEYS[:5]] + [proof["turnover1530"]]
            == item["lastRegularMinute"], "closing")
    volume, value = sum(b["volume"] for b in bars), sum(b["value"] for b in bars)
    require(p + volume == proof["regularEnd"] and pre_value + value == proof["turnover1530"],
            "exact_regular_totals")
    totals = dict(preVolume=p, regularVolume=volume, postVolume=q, volume=end,
                  preValue=pre_value, regularValue=value, postValue=q*close, value=daily["value"])
    require(all(integer(audit[k]) and audit[k] == x for k,x in totals.items()), "audit_totals")
    regular = dict(code=code, date=date, source="KIS KRX regular only", close=close,
                   bars=bars, coverage=dict(first="090000", last="153000", minutes=n))
    ref = dict(daily, code=code, date=date, volume=volume, value=value)
    require(regular_ok(regular, code, date, ref) and audit.get("regularBars", bars) == bars,
            "regular_bars")
    return dict(regular, status="restricted_exact", reason=proof["reason"],
                priceLevelsEligible=True, alertEnabled=False, volumeGap=0, valueGap=0)


def restricted(obj, code, date, daily, root=Path("integrated"), document=None):
    """One bad or absent record blocks only the corresponding level calculation."""
    try:
        if not obj or obj.get("status") != "partial" or not re.fullmatch("[0-9A-Z]{6}", code):
            return None
        require(dt.date.fromisoformat(date).isoformat() == date, "date")
        if document is None:
            path = root / "intraday" / code / "sessions" / (date + ".json")
            if not path.exists():
                path = root.parent / "session-audits" / (date + ".json")
            document = json.loads(path.read_text(encoding="utf-8"))
        require(document["date"] == date and document["checks"]["nxDailyRows"] == 0, "session")
        item, = [x for x in document["results"] if x["code"] == code]
        return checked_bars(obj, code, date, daily, item)
    except (ValueError, TypeError, KeyError, IndexError, OSError, AttributeError, ArithmeticError):
        return None


if __name__ == "__main__":
    # One batch per JS build. Validate the very inputs the chart builder read.
    result = {}
    for row in json.load(sys.stdin):
        index = row.pop("index")
        data = restricted(**row)
        if data:
            result[index] = data
    json.dump(result, sys.stdout, separators=(",", ":"))
