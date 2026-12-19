from scan import inspect_stock
from collect_leader_minutes import read,write,Path
audit={}
for r in read(Path('leader-history/2026-12-16.json'))['leaders']:
    c=r['code']
    for date in ['2026-12-17','2026-12-18']:
        row=inspect_stock(dict(itemCode=c,stockName=r['name'],market='KRX'),date)
        audit[c+'/'+date]={k:row.get(k) for k in ['date','code','open','high','low','close','volume','value','warning']}
write(Path('regular-reference.json'),audit)
