"""500억봉 scanner. Public observations, explicit dates, no broker credentials.

The four comparisons follow the user's Kiwoom condition and the existing
scanner/five_hundred_bar.py. Data/session verification remains independent.
"""
import argparse
import concurrent.futures
import datetime as dt
from decimal import Decimal
import json
import math
import pathlib
import re
import time
import urllib.request

KST = dt.timezone(dt.timedelta(hours=9))
THRESHOLD = 50_000_000_000
THRESHOLD_150 = 15_000_000_000
MARKET_LIST_FILE = pathlib.Path('.market-rows.json')


def integer(value, positive=False):
    if isinstance(value, bool) or value is None:
        raise ValueError('숫자 누락')
    text = str(value).replace(',', '').strip()
    if not re.fullmatch(r'\d+(?:\.0+)?', text):
        raise ValueError('0 이상의 정수 필요')
    value = int(Decimal(text))
    if value > 9_007_199_254_740_991:
        raise ValueError('정확하게 표시할 수 있는 정수 범위 초과')
    if positive and value <= 0:
        raise ValueError('가격은 0보다 커야 합니다')
    return value


def evaluate(row):
    """One canonical Python implementation; compare integer products exactly."""
    result = dict(row)
    try:
        o, h, low, c = (integer(row.get(k), positive=True) for k in ('open', 'high', 'low', 'close'))
        value = integer(row.get('value'))
        if not low <= min(o, c) <= max(o, c) <= h:
            raise ValueError('OHLC 가격 범위 오류')
        result.update(open=o, high=h, low=low, close=c, value=value)
        previous = integer(row.get('previous_close'), positive=True)
        gates = [value >= THRESHOLD, h * 100 >= low * 115,
                 h * 100 >= previous * 115, c * 100 >= o * 109]
        result.update(previous_close=previous, gates=gates,
                      status='match' if all(gates) else 'rejected')
    except (ValueError, TypeError):
        result.update(status='unresolved', gates=None, warning=result.get('warning') or '가격·거래대금 또는 전일 종가 미확인')
    if result.get('warning'):
        result['status'] = 'unresolved'
    return result


def get_json(url, referer=None):
    headers = {'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'}
    if referer:
        headers['Referer'] = referer
    request = urllib.request.Request(url, headers=headers)
    for attempt in range(2):
        try:
            with urllib.request.urlopen(request, timeout=20) as response:
                return json.loads(response.read(), parse_float=Decimal)
        except Exception:
            if attempt:
                raise
            time.sleep(.6)


def market_pages(market, page_size):
    url = (f'https://m.stock.naver.com/api/stocks/marketValue/{market}'
           f'?page={{}}&pageSize={page_size}')
    first = get_json(url.format(1))
    total = integer(first['totalCount'], positive=True)
    rows, errors = {}, []
    for number in range(1, math.ceil(total / page_size) + 1):
        try:
            if number > 1:
                time.sleep(.08)
            batch = first if number == 1 else get_json(url.format(number))
            if integer(batch['totalCount']) != total:
                errors.append(f'{market} 수집 중 종목 수 변동')
            for row in batch['stocks']:
                code = row.get('itemCode', '')
                if not re.fullmatch(r'[0-9A-Z]{6}', code):
                    errors.append(f'{market} 종목코드 형식 미확인')
                    continue
                rows[code] = dict(row, market=market)
        except Exception as exc:
            errors.append(f'{market} {number}페이지 수집 실패: {type(exc).__name__}')
    return rows, total, errors


def market_rows():
    stocks, errors = {}, []
    for market in ('KOSPI', 'KOSDAQ'):
        rows, total, page_errors = {}, None, []
        # A different page boundary can recover symbols skipped when a sorted list moves.
        for page_size in (100, 97):
            try:
                batch, expected, issues = market_pages(market, page_size)
            except Exception as exc:
                page_errors.append(f'{market} 목록 수집 실패: {type(exc).__name__}')
                continue
            rows = {**rows, **batch} if total == expected else batch
            total, page_errors = expected, issues
            if len(rows) == total and not page_errors:
                break
        if len(rows) != total:
            errors.append(f'{market} 고유 종목 {len(rows)}/{total or "미확인"}개 수신')
        errors.extend(dict.fromkeys(page_errors))
        for code, row in rows.items():
            if row.get('stockEndType') != 'stock':
                continue
            if code in stocks:
                errors.append(f'{code} 시장 중복')
            stocks[code] = row
    return list(stocks.values()), errors


def chart_market(listings, errors):
    return dict(stocks=[[row['itemCode'], row['stockName'], (row.get('localTradedAt') or '')[:10]]
                        for row in listings], errors=errors)


def normalize_days(payload, code):
    if payload.get('code') != 200 or not isinstance(payload.get('data'), list):
        raise ValueError('일봉 제공처 오류')
    unique = {}
    for row in payload['data']:
        if row.get('symbolCode') != 'A' + code:
            raise ValueError('일봉 종목 불일치')
        day = str(dt.date.fromisoformat(row['date'][:10]))
        parsed = dict(date=day)
        for source, key in (('openingPrice', 'open'), ('highPrice', 'high'), ('lowPrice', 'low'),
                            ('tradePrice', 'close'), ('accTradePrice', 'value'),
                            ('accTradeVolume', 'volume'), ('prevClosingPrice', 'previous_close')):
            parsed[key] = integer(row.get(source))
        if day in unique and unique[day] != parsed:
            raise ValueError('중복 일봉 충돌')
        unique[day] = parsed
    return sorted(unique.values(), key=lambda r: r['date'])


def inspect_stock(quote, target):
    code = quote['itemCode']
    base = dict(code=code, name=quote['stockName'], market=quote['market'], date=target,
                status='unresolved', gates=None, warning='', bars=[])
    try:
        history = normalize_days(get_json(
            f'https://finance.daum.net/api/quote/A{code}/days?symbolCode=A{code}&page=1&perPage=80&pagination=true',
            f'https://finance.daum.net/quotes/A{code}'), code)
        current = next((r for r in history if r['date'] == target), None)
        if current is None:
            raise ValueError('기준일 일봉 없음')
        prior = [r for r in history if r['date'] < target and r['close'] > 0]
        if not prior:
            raise ValueError('직전 거래 봉 없음')
        previous = prior[-1]
        base.update(current)
        base['previous_date'] = previous['date']
        if current['previous_close'] != previous['close']:
            raise ValueError('전일 종가와 기준가 불일치')
        check = get_json(f'https://m.stock.naver.com/front-api/stock/domestic/price/list?code={code}&exchangeType=KRX')
        check = next((r for r in check.get('result', {}).get('items', []) if r.get('tradingDateKst') == target), None)
        if check is None:
            raise ValueError('종가 대조 자료 없음')
        if integer(check.get('regularMarketClosingPrice'), positive=True) != current['close']:
            raise ValueError('다음·네이버 정규장 종가 불일치')
        if integer(check.get('basePrice'), positive=True) != previous['close']:
            raise ValueError('전일 종가 대조 불일치')
        base['bars'] = [[r['date'], r['open'], r['high'], r['low'], r['close'], r['volume']]
                        for r in history if r['date'] <= target and r['open'] > 0][-60:]
        base.update(source='다음 금융 KRX 정규장 일봉 · 네이버 종가 대조')
        return evaluate(base)
    except Exception as exc:
        base.update(warning=str(exc) if isinstance(exc, ValueError) else '시세 수신 실패', status='unresolved')
        return base


def collect(now=None, market=None):
    now = now or dt.datetime.now(KST)
    listings, list_errors = market if market is not None else market_rows()
    quotes = [row for row in listings if not re.search(r'스팩|SPAC', row['stockName'], re.I)]
    errors = list(list_errors)
    if not quotes:
        raise RuntimeError('시장 목록 수신 실패. 기존 결과를 유지합니다.')
    # Use the actually observed date, never invent the prior business day.
    dates = [q.get('localTradedAt', '')[:10] for q in quotes if q.get('localTradedAt')]
    target = max(dates) if dates else None
    if not target:
        raise RuntimeError('시장 기준일 확인 실패')
    candidates, unknown = [], []
    original_codes = set()
    stale = 0
    for quote in quotes:
        if quote.get('localTradedAt', '')[:10] != target:
            stale += 1
            continue
        try:
            # Broad public quote candidate filter only. Final amount is from daily OHLCV.
            estimate = integer(quote.get('accumulatedTradingValueRaw'))
            if estimate >= THRESHOLD_150 - 10_000_000:
                candidates.append(quote)
            if estimate >= THRESHOLD - 10_000_000:
                original_codes.add(quote['itemCode'])
        except ValueError:
            unknown.append(dict(code=quote['itemCode'], name=quote['stockName'], market=quote['market'],
                                date=target, status='unresolved', gates=None, bars=[], warning='목록 거래대금 미확인'))
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        rows = list(pool.map(lambda q: inspect_stock(q, target), candidates))
    rows150 = [row for row in rows if THRESHOLD_150 <= (row.get('value') or 0) < THRESHOLD]
    rows150.sort(key=lambda row: -row['value'])
    checked150 = sum('value' in row for row in rows)
    unresolved150 = len(rows) - checked150 + len(unknown)
    rows = [row for row in rows if row['code'] in original_codes or (row.get('value') or 0) >= THRESHOLD]
    rows.extend(unknown)
    if stale:
        errors.append(f'기준일 시세 없는 {stale}종목은 미수신으로 집계')
    rows.sort(key=lambda r: -(r.get('value') or 0))
    checked = sum(r['status'] != 'unresolved' for r in rows)
    if original_codes and checked == 0:
        reasons = sorted(set(r.get('warning', '자료 미확인') for r in rows))[:3]
        raise RuntimeError('후보 일봉을 검증하지 못했습니다. 기존 결과를 유지합니다. ' + ' · '.join(reasons))
    provisional = target == now.date().isoformat() and now.time() < dt.time(15, 40)
    return dict(schema=1, date=target, as_of=now.isoformat(), source='다음 금융 · 네이버 금융 공개 시세',
                basis='KRX 정규장 일봉 OHLC·실제 거래대금', provisional=provisional,
                universe=len(quotes), candidates=len(rows) - len(unknown), stale=stale, errors=errors,
                complete=not errors and not unknown and all(r['status'] != 'unresolved' for r in rows),
                rows=rows, rows150=rows150, unresolved150=unresolved150,
                checked150=checked150, note='공개 시세 기준 조건 판정. 키움 HTS 결과와의 일치 여부는 별도 대조가 필요합니다.')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', default='latest.json')
    args = parser.parse_args()
    out = pathlib.Path(args.output)
    try:
        listings, errors = market_rows()
        MARKET_LIST_FILE.write_text(json.dumps(chart_market(listings, errors), ensure_ascii=False), encoding='utf-8')
        result = collect(market=(listings, errors))
    except Exception as exc:
        status = dict(ok=False, attempted_at=dt.datetime.now(KST).isoformat(), error=str(exc))
        out.with_name('update-status.json').write_text(json.dumps(status, ensure_ascii=False), encoding='utf-8')
        print(status['error'])
        if not out.exists():
            raise
        return
    rows150 = result.pop('rows150')
    unresolved150 = result.pop('unresolved150')
    checked150 = result.pop('checked150')
    path150 = out.with_name('150b.json')
    if checked150 or not unresolved150 or not path150.exists():
        temporary150 = path150.with_suffix('.tmp')
        temporary150.write_text(json.dumps(dict(date=result['date'], as_of=result['as_of'],
            rows=rows150, unresolved=unresolved150, partial=bool(result['errors'] or unresolved150),
            provisional=result['provisional']),
            ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
        temporary150.replace(path150)
    temporary = out.with_suffix('.tmp')
    temporary.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    temporary.replace(out)
    out.with_name('update-status.json').write_text(json.dumps(dict(ok=True, attempted_at=result['as_of']), ensure_ascii=False), encoding='utf-8')
    print(f"{result['date']}: {len(result['rows'])} candidates, {sum(r['status'] == 'match' for r in result['rows'])} matches")


if __name__ == '__main__':
    main()
