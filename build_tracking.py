"""Build the follow-up view from recorded scanner detections and public daily bars."""
import json
from pathlib import Path
import subprocess


def read(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def build(filename, evaluator=None):
    latest = read(filename)
    coverage = Path('box-history/index.json')
    date = max(latest['date'], read(coverage)['date']) if coverage.exists() else latest['date']
    benchmark = Path('box-history/005930.json')
    trading_days = {bar[0] for row in latest['rows'] for bar in row.get('bars', []) if bar[0] <= date}
    if benchmark.exists():
        trading_days.update(bar[0] for bar in read(benchmark)['bars'] if bar[0] <= date)
    dates = sorted(trading_days | {date})[-4:]
    if len(dates) < 4:
        reference = read('latest.json')
        dates = sorted(set(dates) | {bar[0] for row in reference['rows']
                       for bar in row.get('bars', []) if bar[0] <= date})[-4:]
    commits = subprocess.check_output(['git', 'log', '--format=%H', '-60', '--', filename],
                                      text=True).splitlines()
    snapshots = {}
    for commit in commits:
        try:
            snapshot = json.loads(subprocess.check_output(['git', 'show', f'{commit}:{filename}']))
        except (subprocess.CalledProcessError, ValueError):
            continue
        if snapshot.get('date') in dates[:-1] and not snapshot.get('provisional'):
            snapshots.setdefault(snapshot['date'], snapshot)
        if len(snapshots) == len(dates) - 1:
            break
    if evaluator:
        script = """import {evaluate150} from './engine.js';
import {readFileSync} from 'node:fs';
const snapshots = JSON.parse(readFileSync(0, 'utf8'));
for (const snapshot of Object.values(snapshots)) {
  snapshot.rows = snapshot.rows.map(evaluate150).filter(row => row.status === 'match');
}
process.stdout.write(JSON.stringify(snapshots));"""
        snapshots = json.loads(subprocess.check_output(
            ['node', '--input-type=module', '-e', script],
            input=json.dumps(snapshots).encode('utf-8')))

    groups = []
    for day, origin in enumerate(reversed(dates[:-1]), 1):
        snapshot = snapshots.get(origin)
        stocks = []
        for row in (snapshot or {}).get('rows', []):
            if row['status'] != 'match':
                continue
            code = row['code']
            path = Path('box-history') / f'{code}.json'
            bars = {bar[0]: bar[:6] for bar in row.get('bars', [])}
            if path.exists():
                bars.update((bar[0], bar[:8]) for bar in read(path)['bars'])
            ordered = sorted(bars)
            for i, day_key in enumerate(ordered):
                bar = bars[day_key]
                averages = [bar[offset] if len(bar) > offset and bar[offset] is not None
                            else sum(bars[d][4] for d in ordered[i + 1 - period:i + 1]) / period
                            if i + 1 >= period else None
                            for offset, period in ((6, 5), (7, 20))]
                bars[day_key] = bar[:6] + averages
            before = [d for d in ordered if d < origin][-12:]
            slots = before + dates[dates.index(origin):]
            stocks.append(dict(name=row['name'], code=code, slots=slots,
                               bars=[bars.get(d) for d in slots]))
        groups.append(dict(day=day, origin=origin, recorded=snapshot is not None, stocks=stocks))
    return dict(date=date, groups=groups)


data = build('latest.json')
data['amount150'] = build('150b.json', evaluator=True)
Path('_site/tracking.json').write_text(json.dumps(data, ensure_ascii=False,
    separators=(',', ':')), encoding='utf-8')
