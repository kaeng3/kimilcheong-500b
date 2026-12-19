from collect_leader_minutes import *
from scan import inspect_stock

prior={r['code'] for r in read(Path('leader-history/2026-12-16.json'))['leaders']}
leaders=[r for r in read(Path('leader-history/2026-12-17.json'))['leaders'] if r['code'] not in prior]
date='2026-12-18'
ref_path=Path('regular-daily/2026-12-18.json')
refs=read(ref_path)
for name in ['latest.json','150b.json']:
    for row in read(Path(name))['rows']:
        if row.get('date')==date and not row.get('warning') and row.get('volume') and row['code'] in [r['code'] for r in leaders]:
            refs[row['code']]={k:row[k] for k in ('date','code','open','high','low','close','volume','value')}
assert len({r['code'] for r in leaders})==len(leaders)==7
key=os.environ['KIS_APP_KEY']
secret=os.environ['KIS_APP_SECRET']
token=request('/oauth2/tokenP',{'content-type':'application/json'},body={'grant_type':'client_credentials','appkey':key,'appsecret':secret})['access_token']
headers={'authorization':'Bearer '+token,'appkey':key,'appsecret':secret,'tr_id':'FHKST03010230','custtype':'P','content-type':'application/json'}
audit=[]
for r in leaders:
    c=r['code']
    if c not in refs:
        row=inspect_stock(dict(itemCode=c,stockName=r['name'],market='KRX'),date)
        if not row.get('warning'):
            refs[c]={k:row[k] for k in ('date','code','open','high','low','close','volume','value')}
    for date in ['2026-12-18']:
        p=Path('intraday')/c/(date+'.json')
        retained=p.exists()
        if retained:
            obj=read(p)
        else:
            for attempt in range(3):
                try:
                    rows=collect(headers,c,date.replace('-',''))
                    if rows: break
                except RuntimeError:rows=[]
                time.sleep(2)
            if not rows:
                audit.append([c,date,'empty'])
                continue
            bars=aggregate(rows)
            coverage=dict(minutes=len(rows),first=rows[0]['time'],last=rows[-1]['time'])
            obj=dict(code=c,date=date,source='KIS KRX 1-minute aggregated to 5-minute',status='partial',coverage=coverage,close=rows[-1]['close'],closeSource='KIS last regular minute',bars=bars,clusters=[],alertEnabled=False)
            if regular_ok(obj,c,date,refs.get(c)):
                obj.update(status='reconciled',priceLevelsEligible=True,clusters=analyze(bars,obj['close']))
            write(p,obj)
        bars=obj['bars']
        summary=[bars[0]['open'],max(b['high'] for b in bars),min(b['low'] for b in bars),bars[-1]['close'],sum(b['volume'] for b in bars)]
        audit.append([c,date,retained,obj['coverage'],summary,refs.get(c)])
        print(audit[-1],flush=True)
write(ref_path,refs)
