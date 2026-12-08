"""Build one public rolling history file per stock."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from xml.etree import ElementTree
from scan import MARKET_LIST_FILE, chart_market, get_json, integer, market_rows, normalize_days

LIMIT = 120
PERIODS = (5, 20, 60, 120)
KST = timezone(timedelta(hours=9))


def parse_history(xml, cutoff):
    rows = {}
    for item in ElementTree.fromstring(xml.decode('euc-kr')).iter('item'):
        day, *prices = item.attrib['data'].split('|')
        day = date(int(day[:4]), int(day[4:6]), int(day[6:])).isoformat()
        opening, high, low, close, volume = map(integer, prices)
        if day <= cutoff and 0 < low <= min(opening, close) <= max(opening, close) <= high and volume >= 0:
            rows[day] = [day, opening, high, low, close, volume]
    return [rows[day] for day in sorted(rows)]


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}


def write_json(path, payload):
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    temporary.replace(path)


def rolling_payload(rows):
    closes = [0]
    for row in rows:
        closes.append(closes[-1] + row[4])
    bars = [
        row + [round((closes[i] - closes[i - n]) / n, 4) if i >= n else None for n in PERIODS]
        for i, row in enumerate(rows, 1)
    ][-LIMIT:]
    window = rows[-100:]
    anchor = None
    if 0 < len(window) < 100:
        peak = max(window, key=lambda row: row[2])
        anchor = [peak[2], peak[0], rows[-1][0], True]
    elif len(window) == 100:
        for i in range(94, 4, -1):
            day, _, high, *_ = window[i]
            before = [row[2] for row in window[i - 5:i]]
            after = [row[2] for row in window[i + 1:i + 6]]
            if high >= max(before) and high > min(before) and high > max(after):
                anchor = [high, day, rows[-1][0], False]
                break
    return {'bars': bars, 'anchor': anchor}


def recent_daum_bar(code, cutoff):
    symbol = 'A' + code
    history = normalize_days(get_json(
        f'https://finance.daum.net/api/quote/{symbol}/days?symbolCode={symbol}&page=1&perPage=10&pagination=true',
        f'https://finance.daum.net/quotes/{symbol}'), code)
    row = next((row for row in history if row['date'] == cutoff), None)
    if not row:
        return None
    bar = [row[key] for key in ('date', 'open', 'high', 'low', 'close', 'volume')]
    _, opening, high, low, close, volume = bar
    return bar if 0 < low <= min(opening, close) <= max(opening, close) <= high and volume >= 0 else None


def refresh(code, output, cutoff, source, scanner_bars, historical):
    path = output / (code + '.json')
    previous_bars = {}
    try:
        previous_bars = {bar[0]: bar for bar in (read_json(path) if not source else {}).get('bars', [])}
        if source:
            xml = (source / (code + '.xml')).read_bytes()
        else:
            params = urlencode(dict(symbol=code, timeframe='day', count=240, requestType=0))
            request = Request('https://fchart.stock.naver.com/sise.nhn?' + params,
                              headers={'User-Agent': 'Mozilla/5.0'})
            try:
                with urlopen(request, timeout=8) as response:
                    xml = response.read()
            except OSError:
                xml = b'<chart/>'
        try:
            rows = parse_history(xml, cutoff)
        except (ValueError, KeyError, ElementTree.ParseError):
            if source:
                raise
            rows = []
        scan = scanner_bars.get(code, [])
        fresh = scan[-1] if scan else None
        if not fresh and not source and not historical and (not rows or rows[-1][0] < cutoff):
            try:
                fresh = recent_daum_bar(code, cutoff)
            except (OSError, ValueError, KeyError):
                fresh = None
        if fresh and (not rows or rows[-1][0] <= fresh[0]):
            if rows and rows[-1][0] == fresh[0]:
                rows[-1] = fresh
            else:
                rows.append(fresh)
        if previous_bars and max(previous_bars) > cutoff:
            return max(previous_bars)
        if len(rows) <= 1 and scan:
            rows = scan
        if not rows or (previous_bars and max(previous_bars) >= rows[-1][0]
                        and rows[-1][0] < cutoff):
            return max(previous_bars, default=None)
        incoming = {bar[0]: bar for bar in rows}
        combined = {**{day: bar[:6] for day, bar in previous_bars.items() if day <= cutoff}, **incoming}
        rows = [combined[day] for day in sorted(combined)]
        payload = rolling_payload(rows)
        for bar in payload['bars']:
            old = previous_bars.get(bar[0])
            if old and old[:6] == bar[:6]:
                for i in range(6, min(len(old), len(bar))):
                    if bar[i] is None:
                        bar[i] = old[i]
        if fresh and rows[-1][0] == fresh[0]:
            payload['source'] = '네이버 일봉 · 최신 봉 다음 금융 KRX'
        write_json(path, payload)
        return rows[-1][0]
    except (OSError, ValueError, KeyError, ElementTree.ParseError):
        return max(previous_bars, default=None)


def report_history(output, cutoff, catalog, listed, market_errors, dates):
    latest = {code for code, day in dates.items() if day and day >= cutoff}
    exceptions = {code: {'date': day, 'outside_market_list': bool(listed and not market_errors and code not in listed)}
                  for code, day in dates.items() if code not in latest}
    checked_at = datetime.now(KST).isoformat()
    write_json(output / 'index.json', dict(date=cutoff, checked_at=checked_at,
        stocks=sorted(catalog.items()), current=len(latest), available=sum(bool(day) for day in dates.values()),
        listed=len(listed), listed_current=len(listed & latest), market_errors=market_errors,
        exceptions=exceptions))
    if exceptions:
        print(f'No {cutoff} bar: {", ".join(exceptions)}')
    print(f'Chart history: {len(latest)}/{len(dates)} at {cutoff}, '
          f'{len(listed & latest)}/{len(listed)} in the current market list.')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', type=Path)
    parser.add_argument('--output', type=Path, default=Path('box-history'))
    parser.add_argument('--code', action='append')
    parser.add_argument('--date', type=date.fromisoformat)
    args = parser.parse_args()
    snapshots = [read_json(Path(name)) for name in ('latest.json', '150b.json')]
    market = {} if args.source else (read_json(MARKET_LIST_FILE) or chart_market(*market_rows()))
    market_dates = [day for _, _, day in market.get('stocks', []) if day]
    observed_dates = market_dates + [snapshot['date'] for snapshot in snapshots if snapshot.get('date')]
    cutoff = args.date.isoformat() if args.date else max(observed_dates)
    scanner_bars = {}
    if not args.source:
        for snapshot in snapshots:
            if snapshot.get('date') != cutoff:
                continue
            for row in snapshot['rows']:
                bars = row.get('bars')
                if not row.get('warning') and bars and bars[-1][0] == cutoff:
                    scanner_bars[row['code']] = [bar[:6] for bar in bars]
    listed = {code: name for code, name, _ in market.get('stocks', [])}
    market_errors = market.get('errors', [])
    catalog = dict(read_json(args.output / 'index.json').get('stocks', []))
    catalog.update(read_json(Path('stocks.json')))
    for theme in read_json(Path('themes.json')).get('themes', []):
        for code, name in theme['members']:
            catalog.setdefault(code, name)
    for snapshot in snapshots:
        catalog.update((row['code'], row['name']) for row in snapshot.get('rows', []))
    catalog.update(listed)
    catalog = {code: name for code, name in catalog.items() if re.fullmatch(r'[0-9A-Z]{6}', code)}
    codes = sorted(set(args.code) if args.code else catalog)
    if not all(re.fullmatch(r'[0-9A-Z]{6}', code) for code in codes):
        parser.error('Invalid stock code')
    historical = set(catalog) - listed.keys() if listed and not market_errors else set()
    args.output.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=12) as pool:
        def refresh_code(code):
            return refresh(code, args.output, cutoff, args.source, scanner_bars, code in historical)

        dates = dict(zip(codes, pool.map(refresh_code, codes)))
        missing = [code for code, day in dates.items() if (not day or day < cutoff) and code not in historical]
        if missing and not args.source:
            dates.update(zip(missing, pool.map(refresh_code, missing)))
    if not any(dates.values()):
        raise SystemExit('No box history files are available.')
    if not args.code:
        report_history(args.output, cutoff, catalog, set(listed), market_errors, dates)


if __name__ == '__main__':
    main()
