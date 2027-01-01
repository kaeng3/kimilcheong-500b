"""Build one date-consistent feed using the production checkout as read-only input."""
from pathlib import Path
import json,sys,subprocess,datetime
def read(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))
def build():
    idx=read('integrated/box-history/index.json')
    date=idx['date']
    datetime.date.fromisoformat(date)
    if date<'2026-12-30': raise ValueError("stale")
    feed=dict(date=date,version=idx['checked_at'],main=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),markets={},selections={},themes=[],news=read('daily-news.json'))
    for key,base in [('UN','integrated/'),('KRX','')]:
        records={}
        for kind,path in [('500B','latest.json'),('150B','150b.json')]:
            x=read(base+path)
            if x['date']!=date or x.get('provisional') or x.get('complete') is False or x.get('partial'): raise ValueError(base+path+" incomplete")
            for r in x['rows']:
                if r['status']!='match':continue
                if r['date']!=date or not r['previous_close']: raise ValueError("invalid match")
                row={k:r[k] for k in ['name','open','high','low','close','volume','value','previous_close']}
                row.update(signal=kind,bars=[b[:6] for b in r['bars'][-125:]])
                records.setdefault(r['code'],row)
        feed['markets'][key]=dict(asof=x['as_of'],items=records)
    for p in sorted(Path('integrated/leader-history').glob('*.json'))[-125:]:
        if '2026-12-30'<=p.stem<=date:
            obj=read(p)
            if obj['date']!=p.stem: raise ValueError("bad selection date")
            feed['selections'][p.stem]=obj['leaders']
    for t in read('themes.json')['themes']:
        feed['themes'].append([t['group'],t['name'],t['members'],[[q.get('stage',''),q.get('name',''),[[z['code'],z.get('role','')] for z in q.get('items',[]) if z.get('code')]] for q in t.get('processes') or []]])
    if len(feed['themes'])<10: raise ValueError("missing themes")
    if idx['checked_at']!='2026-12-30T20:17:49.776424+09:00':
        study=read('study29/study.json')
        if study['date']!=date or study['version']!=idx['checked_at']: raise ValueError("study mismatch")
        feed['study']=study
    Path('../version.json').write_text(json.dumps({k:feed[k] for k in ('main','version','date')}))
    print(date,feed['main'],len(feed['themes']),[len(v['items']) for v in feed['markets'].values()],len(feed['selections']))
    Path('../feed.json').write_text(json.dumps(feed,ensure_ascii=False,separators=(',',':'),allow_nan=False))
if __name__=='__main__':build()
