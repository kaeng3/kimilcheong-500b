import pandas as pd, numpy as np,json
from pathlib import Path
d=pd.read_csv('daily.csv',dtype={'code':str})
codes=json.load(open('codes.json'))
keys=['code','date']
assert not d.duplicated(keys).any() and set(d.code)<=set(codes)
assert ((d.low>0)&(d.low<=d[['open','close']].min(axis=1))&(d.high>=d[['open','close']].max(axis=1))&(d.volume>=0)&(d.value>=0)).all()
q=d[d.date.str.startswith('2026')].sort_values(keys)
dates=q.date.unique();print('days',len(dates),min(dates),max(dates),'symbols',q.code.nunique(),'rows',len(q))
print('counts',q.groupby('code').size().value_counts().head(8))
print(q.groupby(q.date.str[:7]).agg(symbols=('code','nunique'),days=('date','nunique'),observations=('date','size')))
if Path('check.csv').exists():
 check=pd.read_csv('check.csv',dtype={'code':str})
 y=d.merge(check,on=keys,how='outer',indicator=True)
 print(y._merge.value_counts())
 for k in ['open','high','low','close','volume','value']:
  print(k,((y[k+'_x']!=y[k+'_y'])&(y._merge=='both')).sum())
a=pd.read_csv('events.csv',dtype={'code':str})
print('contacts',a.shape,a.code.nunique(),a.date.min(),a.date.max())
assert (a.date>a.observed).all()
print('leader input',a.leader.value_counts())
print('missing codes',sorted(set(codes)-set(q.code)))
