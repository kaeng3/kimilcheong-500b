from collect_leader_minutes import *
from build_box_history import refresh
from tempfile import TemporaryDirectory
leaders=read(Path('leader-history/2026-12-16.json'))['leaders']
assert len({r['code'] for r in leaders})==len(leaders)==7
key=os.environ['KIS_APP_KEY']
secret=os.environ['KIS_APP_SECRET']
token=request('/oauth2/tokenP',{'content-type':'application/json'},body={'grant_type':'client_credentials','appkey':key,'appsecret':secret})['access_token']
headers={'authorization':'Bearer '+token,'appkey':key,'appsecret':secret,'tr_id':'FHKST03010230','custtype':'P','content-type':'application/json'}
audit=[]
for r in leaders:
    c=r['code']
    with TemporaryDirectory() as tmp:
        refresh(c,Path(tmp),'2026-12-18',None,{},True)
        p=Path(tmp)/(c+'.json')
        daily={b[0]:b[:6] for b in read(p)['bars']} if p.exists() else {}
    for date in ['2026-12-17','2026-12-18']:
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
            write(p,obj)
        bars=obj['bars']
        summary=[bars[0]['open'],max(b['high'] for b in bars),min(b['low'] for b in bars),bars[-1]['close'],sum(b['volume'] for b in bars)]
        audit.append([c,date,retained,obj['coverage'],summary,daily.get(date)])
        print(audit[-1],flush=True)
write(Path('follow-audit.json'),audit)
