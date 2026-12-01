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
from scan import integer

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


def refresh(code, output, cutoff, source):
    path = output / (code + '.json')
    try:
        if source:
            xml = (source / (code + '.xml')).read_bytes()
        else:
            params = urlencode(dict(symbol=code, timeframe='day', count=240, requestType=0))
            request = Request('https://fchart.stock.naver.com/sise.nhn?' + params,
                              headers={'User-Agent': 'Mozilla/5.0'})
            with urlopen(request, timeout=8) as response:
                xml = response.read()
        rows = parse_history(xml, cutoff)
        if not rows:
            return False
        if path.exists():
            previous = json.loads(path.read_text(encoding='utf-8'))['bars']
            if previous and (previous[-1][0] > rows[-1][0] or len(previous) > len(rows)):
                return False
        payload = rolling_payload(rows)
        temporary = path.with_suffix('.tmp')
        temporary.write_text(json.dumps(payload, separators=(',', ':')), encoding='utf-8')
        temporary.replace(path)
        return True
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
    codes = args.code or [code for code, _ in json.loads(Path('stocks.json').read_text(encoding='utf-8'))]
    codes = sorted({code for code in codes if re.fullmatch(r'[0-9A-Z]{6}', code)})
    args.output.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=12) as pool:
        updated = sum(pool.map(lambda code: refresh(code, args.output, cutoff, args.source), codes))
    print(f'Box history: {updated}/{len(codes)} refreshed, {len(list(args.output.glob("*.json")))} available.')
    if not any(args.output.glob('*.json')):
        raise SystemExit('No box history files are available.')


if __name__ == '__main__':
    main()
