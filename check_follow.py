from scan import inspect_stock
from collect_leader_minutes import read,write,Path
audit=read(Path("regular-reference.json"))
for p in sorted(Path('leader-history').glob('2026-12-1[678].json')):
    date=p.stem
    for r in read(p)['leaders']:
        c=r['code']
        if c+'/'+date in audit:continue
        row=inspect_stock(dict(itemCode=c,stockName=r['name'],market='KRX'),date)
        audit[c+'/'+date]={k:row.get(k) for k in ['date','code','open','high','low','close','volume','value','warning']}
        print(c,date,row.get('warning'))
write(Path('regular-reference.json'),audit)
