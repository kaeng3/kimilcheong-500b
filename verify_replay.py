from replay_3days import PLAN,OUT,read,write,Path,snapshot,session,combine,clock,minute_index
from minute_quality import usable
from collections import defaultdict
report=read(OUT/'report.json')
assert snapshot()==report['originalHashes']
expected={(day,c) for day,m in PLAN.items() for c,status in m.items() if status=='partial'}
assert len(expected)==29 and len(report['results'])==29
new={}
for r in report['results']:
    day,c=r['date'],r['code']
    expected.remove((day,c))
    raw=read(Path('audit-rows')/day/(c+'.json'))
    assert (raw['date'],raw['code'])==(day,c)
    d=read(Path('integrated/box-history')/(c+'.json'))['raw'][day]
    assert d==r['daily'] and not r['errors']
    rows,s=combine({k:raw['venues'][k] for k in ('J','NX')},d)
    assert rows==raw['merged'] and s==r['split'] and s['dailyMatched'] and not s['ambiguous']
    assert not raw['venues']['NX'] and all(session(t) in ('regular','after') for t in raw['venues']['J'])
    buckets=defaultdict(list)
    for b in rows:buckets[clock(minute_index(b['time'])//5*5)].append(b)
    bars=[dict(time=t,open=v[0]['open'],close=v[-1]['close'],high=max(x['high'] for x in v),low=min(x['low'] for x in v),volume=sum(x['volume'] for x in v),value=sum(x['value'] for x in v),estimatedMinutes=sum(x['estimated'] for x in v),minutes=len(v)) for t,v in buckets.items()]
    coverage=dict(minutes=len(rows),first=rows[0]['time'],last=rows[-1]['time'],estimatedMinutes=s['estimated'],closeMatches=s['matches']['close'],volumeRatio=s['volumeRatio'],valueRatio=s['valueRatio'])
    ok=r['qualified'] and r['krx']['after']>0
    obj=dict(code=c,date=day,source='KIS J extended / UN daily reconciliation',venueMinutes={'J':r['krx'],'NX':0},probe=False,close=d['close'],coverage=coverage,bars=bars,alertEnabled=False,status='reconciled' if ok else 'partial',priceLevelsEligible=ok)
    assert usable(obj,c,day,d)==ok
    if not ok:obj['reason']='No after-market rows; regular session only'
    write(Path('integrated/intraday')/c/(day+'.json'),obj)
    new[day,c]={k:v for k,v in obj.items() if k!='bars'}
assert not expected
for day,m in PLAN.items():
    for c,status in m.items():
        if status=='reconciled':
            import hashlib
            assert hashlib.sha256((Path('integrated/intraday')/c/(day+'.json')).read_bytes()).hexdigest()==report['originalHashes'][day+'/'+c]
latest=read(Path('integrated/minute-report.json'))
assert latest['date']=='2026-12-18'
latest['results']=[new.get((latest['date'],r['code']),r) for r in latest['results']]
latest.pop('repair',None)
latest.update(reconciled=11,partial=1,complete=False,failed=0,expected=12)
write(Path('integrated/minute-report.json'),latest)
write(OUT/'verified.json',list(new.values()))
