"""Audit KRX opening/closing-price trades separately from eligible UN candles.

The tick endpoint has no date parameter. Only use the most recent completed
session when dated KIS responses and boundary counters all agree.
"""
import datetime as dt
import json
import re
import time
from collections import defaultdict
from pathlib import Path

from collect_leader_minutes import request, clock
from minute_quality import minute_index, integer
from leader_targets import regular_ok

ROOT = "/uapi/domestic-stock/v1/quotations/"
DAILY_KEYS = ("open", "high", "low", "close", "volume", "value")


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def number(value):
    require(re.fullmatch(r"[0-9]{1,16}", str(value)) and integer(int(value)), "bad_number")
    return int(value)


def get(headers, code, tr, name, market="J", **params):
    time.sleep(.45)
    data = request(ROOT + name, dict(headers, tr_id=tr),
                   dict(FID_COND_MRKT_DIV_CODE=market, FID_INPUT_ISCD=code, **params))
    require(isinstance(data, dict) and data.get("rt_cd") == "0", "request_rejected")
    return data


def extract(d):
    return tuple(number(d[k]) for k in ("stck_oprc", "stck_hgpr", "stck_lwpr",
                                         "stck_clpr", "acml_vol", "acml_tr_pbmn"))


def evidence(headers, code, date, daily):
    target = date.replace("-", "")
    ref = tuple(daily[k] for k in DAILY_KEYS)
    require(all(integer(v, 1) for v in ref), "invalid_daily")
    def current():
        rows = get(headers, code, "FHPST02320000", "inquire-daily-overtimeprice")["output2"]
        require(len(rows) >= 2 and rows[0]["stck_bsop_date"] == target, "not_latest_day")
        first = rows[0]
        require(number(first["acml_vol"]) == daily["volume"] and
                number(first["stck_clpr"]) == daily["close"], "daily_conflict")
        require(number(first["ovtm_untp_vol"]) == number(first["ovtm_untp_tr_pbmn"]) == 0,
                "single_price_trades")
        return rows[1]["stck_bsop_date"], number(rows[1]["stck_clpr"])

    prior, previous = current()
    require(len(prior) == 8 and prior.isdigit() and prior < target and previous > 0, "prior_date")
    for venue in ("NX", "J", "UN"):
        data = get(headers, code, "FHKST03010100", "inquire-daily-itemchartprice", venue,
                   FID_INPUT_DATE_1=prior, FID_INPUT_DATE_2=target,
                   FID_PERIOD_DIV_CODE="D", FID_ORG_ADJ_PRC="1")["output2"]
        require(isinstance(data, list), "invalid_daily_payload")
        found = [row for row in data if row.get("stck_bsop_date") == target]
        if venue == "NX":
            require(not found, "nx_daily_present")
        else:
            require(len(found) == 1 and extract(found[0]) == ref, "venue_daily_mismatch")
            if venue == "J":
                old = [row for row in data if row.get("stck_bsop_date") == prior]
                require(len(old) == 1 and number(old[0]["stck_clpr"]) == previous, "prior_conflict")

    flags = get(headers, code, "FHKST01010100", "inquire-price")["output"]
    require(number(flags["acml_vol"]) == daily["volume"] and
            number(flags["acml_tr_pbmn"]) == daily["value"] and
            number(flags["stck_prpr"]) == daily["close"], "current_totals")
    reason = "short_over" if flags.get("short_over_yn") == "Y" else "investment_warning"
    require(reason == "short_over" or flags.get("mrkt_warn_cls_code") == "02",
            "no_supported_restriction")

    def ticks(cursor):
        response = get(headers, code, "FHPST01060000", "inquire-time-itemconclusion",
                       FID_INPUT_HOUR_1=cursor)
        require(number(response["output1"]["acml_vol"]) == daily["volume"], "tick_day_volume")
        rows = response["output2"]
        require(isinstance(rows, list), "invalid_ticks")
        result = []
        for row in rows:
            t = row["stck_cntg_hour"]
            require(re.fullmatch(r"[0-2][0-9][0-5][0-9][0-5][0-9]", t) and t <= cursor,
                    "invalid_trade_time")
            result.append((t, number(row["acml_vol"]), number(row["cnqn"]), number(row["stck_prpr"])))
        return result

    regular_end = ticks("153100")
    require(regular_end and regular_end[0][0][:4] == "1530" and
            regular_end[0][3] == daily["close"], "missing_auction")
    groups = []
    for start, end, cursor in [("083000","084000","085900"), ("154000","160000","160100")]:
        by_volume = {}
        for _ in range(18):
            page = ticks(cursor)
            for tick in page:
                t, counter, qty, price = tick
                if t < start:
                    continue
                require(t < end and qty > 0, "outside_close")
                require(by_volume.setdefault(counter, tick) == tick, "tick_conflict")
            if len(page) < 30 or page[-1][0] < start:
                break
            require(page[-1][0] < cursor, "tick_stall")
            cursor = page[-1][0]
        else:
            raise ValueError("tick_budget")
        groups.append([by_volume[k] for k in sorted(by_volume)])

    # The dated intraday endpoint and latest daily must still point to this session.
    stamp = get(headers, code, "FHKST03010200", "inquire-time-itemchartprice",
                FID_INPUT_HOUR_1="153000", FID_PW_DATA_INCU_YN="N", FID_ETC_CLS_CODE="")["output2"][0]
    require(stamp["stck_bsop_date"] == target and stamp["stck_cntg_hour"] == "153000"
            and number(stamp["stck_prpr"]) == daily["close"] and current() == (prior, previous),
            "stale_ticks")
    return dict(code=code, date=date, prior=prior, previous=previous, reason=reason,
                regularEnd=regular_end[0][1], turnover1530=number(stamp["acml_tr_pbmn"]),
                singlePriceVolume=0, pre=groups[0], post=groups[1])


def close_minutes(trades, start, end, price, counter):
    volumes = defaultdict(int)
    previous = ""
    for t, cumulative, qty, execution in trades:
        require(re.fullmatch(r"[0-9]{4}[0-5][0-9]", t) and previous <= t and start <= t < end,
                "wrong_window")
        require(integer(qty, 1) and execution == price and counter + qty == cumulative,
                "tick_gap_or_price")
        volumes[t[:4]+"00"] += qty
        counter = cumulative
        previous = t
    return [[t, price, v] for t, v in volumes.items()], counter


def reconcile(code, date, daily, rows, proof):
    """Return a separate accounting record. No synthetic time or UN eligibility."""
    require(proof["code"] == code and proof["date"] == date and
            proof["singlePriceVolume"] == 0, "identity")
    require(daily.get("code", code) == code and daily.get("date", date) == date and
            all(integer(daily[k],1) for k in DAILY_KEYS) and integer(proof["previous"],1),
            "daily_identity")
    require(proof["reason"] in ("investment_warning", "short_over"), "restriction")
    previous, close = proof["previous"], daily["close"]
    pre, counter = close_minutes(proof["pre"], "083000", "084000", previous, 0)
    pre_volume = counter
    turnover = pre_volume * previous
    buckets = {}
    times = sorted(rows)
    require(times and times[0] == "090000" and times[-1] == "153000", "regular_window")
    if proof["reason"] == "short_over":
        require(times == [clock(t) for t in range(540,931,30)], "auction_cadence")
    for t in times:
        m = minute_index(t)
        require(m is not None and (540 <= m < 920 or m == 930), "bad_minute")
        o, h, l, c, v, total = rows[t]
        require(all(integer(x,1) for x in (o,h,l,c,v,total)) and
                l <= min(o,c) <= max(o,c) <= h, "bad_ohlcv")
        delta = total - turnover
        require(l*v <= delta <= h*v, "bad_turnover")
        counter += v
        turnover = total
        key = clock(m//5*5)
        b = buckets.setdefault(key, dict(time=key, open=o, high=h, low=l, close=c, volume=0,
                                         value=0, minutes=0, estimatedMinutes=0))
        b.update(high=max(h,b["high"]), low=min(l,b["low"]), close=c,
                 volume=b["volume"]+v, value=b["value"]+delta, minutes=b["minutes"]+1)
    require(counter == proof["regularEnd"] and turnover == proof["turnover1530"], "boundary")
    post, final = close_minutes(proof["post"], "154000", "160000", close, counter)
    require(post and final == daily["volume"] and
            turnover + (final-counter)*close == daily["value"], "daily_totals")
    regular = dict(code=code, date=date, source="KIS KRX regular only", close=close,
                   coverage=dict(first=times[0],last=times[-1],minutes=len(times)),
                   bars=list(buckets.values()))
    ref = dict(daily, code=code, date=date, volume=counter-pre_volume, value=turnover-pre_volume*previous)
    require(regular_ok(regular, code, date, ref), "regular_check")
    return dict(code=code, date=date, source="KRX J dated minutes + J closing-price executions",
                reason=proof["reason"], singlePriceVolume=0, preVolume=pre_volume,
                regularVolume=counter-pre_volume, postVolume=final-counter,
                regularValue=ref["value"], preValue=pre_volume*previous, postValue=(final-counter)*close,
                volume=final, value=daily["value"], regularMinutes=len(times),
                preMinutes=pre, postMinutes=post, regularBars=regular["bars"],
                volumeGap=0, valueGap=0, status="sessions_balanced",
                priceLevelsEligible=False, alertEnabled=False)


def recover(headers, code, date, daily, rows):
    """Use saved dated executions for replay. Validate them against fresh J rows."""
    day = dt.date.fromisoformat(date)
    path = Path("session-audits") / (day.isoformat() + ".json")
    if path.exists():
        document = json.loads(path.read_text(encoding="utf-8"))
        require(document["date"] == date, "archive_date")
        matches = [item for item in document["results"] if item["code"] == code]
        if matches:
            require(len(matches) == 1, "duplicate_archive")
            saved = matches[0]
            require(all(saved["daily"][k] == daily[k] for k in DAILY_KEYS), "changed_daily")
            require(list(rows["090000"]) == saved["firstRegularMinute"] and
                    list(rows["153000"]) == saved["lastRegularMinute"], "changed_boundary")
            result = reconcile(code, date, daily, rows, saved["proof"])
            require(all(result[k] == v for k,v in saved["audit"].items()), "changed_session")
            return result
    proof = evidence(headers, code, date, daily)
    audit = reconcile(code, date, daily, rows, proof)
    o, h, l, c, v, total = rows["090000"]
    removed = audit["preValue"] if l*v <= total <= h*v else 0
    item = dict(code=code, daily={k: daily[k] for k in DAILY_KEYS}, proof=proof,
                firstRegularMinute=list(rows["090000"]), lastRegularMinute=list(rows["153000"]),
                firstBucketPreOpenValueRemoved=removed, audit=audit)
    return dict(audit, evidenceDocument=dict(date=date, checks=dict(nxDailyRows=0), results=[item]))
