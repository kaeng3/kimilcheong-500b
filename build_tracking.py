"""Build the follow-up view from recorded scanner detections and public daily bars."""
import json
from pathlib import Path
import subprocess


def read(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


latest = read('latest.json')
date = latest['date']
dates = sorted({bar[0] for row in latest['rows'] for bar in row.get('bars', [])
                if bar[0] <= date} | {date})[-4:]
commits = subprocess.check_output(['git', 'log', '--format=%H', '-60', '--', 'latest.json'],
                                  text=True).splitlines()
snapshots = {}
for commit in commits:
    try:
        snapshot = json.loads(subprocess.check_output(['git', 'show', f'{commit}:latest.json']))
    except (subprocess.CalledProcessError, ValueError):
        continue
    if snapshot.get('date') in dates[:-1] and not snapshot.get('provisional'):
        snapshots.setdefault(snapshot['date'], snapshot)
    if len(snapshots) == len(dates) - 1:
        break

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
            bars.update((bar[0], bar[:6]) for bar in read(path)['bars'])
        before = sorted(d for d in bars if d < origin)[-12:]
        slots = before + dates[dates.index(origin):]
        stocks.append(dict(name=row['name'], code=code, slots=slots,
                           bars=[bars.get(d) for d in slots]))
    groups.append(dict(day=day, origin=origin, recorded=snapshot is not None, stocks=stocks))
Path('_site/tracking.json').write_text(json.dumps(dict(date=date, groups=groups),
    ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
