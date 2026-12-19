"""Descriptive post-selection observations, without alerts or trade signals."""
from statistics import median


def analyze_selection(selected, date, sessions, daily):
    """Use the latest selection as baseline. Never backfill a gap with older bars."""
    if not selected or selected >= date:
        return None
    days = sorted({d for d in sessions if selected < d <= date} | {date})
    result = dict(selected=selected, date=date, sessions=len(days), status="대사 자료 부족")
    window = days[-5:]
    if any(not daily.get(d) for d in [selected, *window]):
        return result
    base, last = daily[selected], daily[date]
    after = [daily[d] for d in window]
    if any(not (r["volume"] > 0 and 0 < r["low"] <= r["close"] <= r["high"])
           for r in [base, *after]):
        return result
    def change(current, previous):
        return round((current / previous - 1) * 100, 2)
    result.update(
        baseVolume=base["volume"], volume=last["volume"],
        volumeChangePct=change(last["volume"], base["volume"]),
        closeChangePct=change(last["close"], base["close"]),
        highChangePct=change(last["close"], base["high"]),
        dayRangePct=change(last["high"], last["low"]),
        position=("선정일 고점 상회" if last["close"] > base["high"] else
                  "선정일 저점 이탈" if last["close"] < base["low"] else
                  "종가 하락" if last["close"] < base["close"] else
                  "종가 상승" if last["close"] > base["close"] else "종가 보합"),
        status="횡보 판단 대기")
    if len(after) == 5:
        ratio = median(r["volume"] for r in after) / base["volume"]
        spread = max(r["high"] for r in after) / min(r["low"] for r in after) - 1
        quiet = spread <= 0.10 + 1e-12
        result.update(rangePct=round(100 * spread, 2), medianVolumePct=round(100 * ratio, 2),
                      status="거래량 감소·횡보" if quiet and ratio <= .6 else
                             "횡보 범위 충족" if quiet else "횡보 범위 초과")
    return result
