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
from scan import get_json, integer, normalize_days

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


def refresh(code, output, cutoff, source, scanner_bars):
    path = output / (code + '.json')
    try:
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
        fresh = scanner_bars.get(code)
        if not fresh and not source and (not rows or rows[-1][0] < cutoff):
            try:
                fresh = recent_daum_bar(code, cutoff)
            except (OSError, ValueError, KeyError):
                fresh = None
        if fresh and (not rows or rows[-1][0] <= fresh[0]):
            if rows and rows[-1][0] == fresh[0]:
                rows[-1] = fresh
            else:
                rows.append(fresh)
        previous = json.loads(path.read_text(encoding='utf-8')) if path.exists() and not source else None
        previous_bars = {bar[0]: bar for bar in (previous or {}).get('bars', [])}
        if previous_bars and max(previous_bars) > cutoff:
            return cutoff in previous_bars
        if not rows or (previous_bars and max(previous_bars) >= rows[-1][0]
                        and rows[-1][0] < cutoff):
            return cutoff in previous_bars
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
        temporary = path.with_suffix('.tmp')
        temporary.write_text(json.dumps(payload, separators=(',', ':')), encoding='utf-8')
        temporary.replace(path)
        if code == '250060':
            print(f'{code} chart latest: {rows[-1][0]}, close={rows[-1][4]}')
        return rows[-1][0] == cutoff
    except (OSError, ValueError, KeyError, ElementTree.ParseError) as error:
        if code == '085620':
            print(f'{code} refresh failed: {error}')
        return False


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', type=Path)
    parser.add_argument('--output', type=Path, default=Path('box-history'))
    parser.add_argument('--code', action='append')
    args = parser.parse_args()
    now = datetime.now(KST)
    cutoff = (now.date() - timedelta(days=now.hour * 60 + now.minute < 940)).isoformat()
    scanner_bars = {}
    if not args.source:
        for filename in ('latest.json', '150b.json'):
            path = Path(filename)
            if not path.exists():
                continue
            snapshot = json.loads(path.read_text(encoding='utf-8'))
            if snapshot.get('date') != cutoff or snapshot.get('provisional'):
                continue
            for row in snapshot['rows']:
                bars = row.get('bars')
                if not row.get('warning') and bars and bars[-1][0] == cutoff:
                    scanner_bars[row['code']] = bars[-1][:6]
    codes = args.code or [code for code, _ in json.loads(Path('stocks.json').read_text(encoding='utf-8'))]
    codes = sorted({code for code in codes if re.fullmatch(r'[0-9A-Z]{6}', code)})
    args.output.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=12) as pool:
        def refresh_code(code):
            return refresh(code, args.output, cutoff, args.source, scanner_bars)

        missing = [code for code, ok in zip(codes, pool.map(refresh_code, codes)) if not ok]
        if missing and not args.source:
            missing = [code for code, ok in zip(missing, pool.map(refresh_code, missing)) if not ok]
    updated = len(codes) - len(missing)
    if missing:
        print(f'No {cutoff} bar after collection: {", ".join(missing)}')
    print(f'Box history: {updated}/{len(codes)} at {cutoff}, {len(list(args.output.glob("*.json")))} available.')
    if not any(args.output.glob('*.json')):
        raise SystemExit('No box history files are available.')


if __name__ == '__main__':
    main()
