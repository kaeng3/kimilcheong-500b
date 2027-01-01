from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np,pandas as pd,json,os
os.chdir(Path(__file__).resolve().parent)
a=pd.read_csv('events.csv',dtype={'code':str})
d=pd.read_csv('daily.csv',dtype={'code':str})
assert not d.duplicated(['date','code']).any()
assert set(d.code)<=set(json.load(open('codes.json')))
a=a.merge(d[['date','code','high','low']],on=['date','code'])
assert (a.observed<a.date).all()
a['turn']=a.react*(np.where(a.side=='S',a.level-a.low,a.high-a.level)<=a.level*.0075)
a['held']=1-a.fail
a['top']=(a.q==5).astype(int)
a['big']=(a.value>=100000000000).astype(int)
a=a[a.leader>=0]
def research(k):
 keys=['date','bucket']+(['q'] if k=='leader' else ['leader'])
 rng=np.random.default_rng(2026)
 rows=[]
 cut='2026-07' if a.date.min()<'2026-02' else '2026-12'
 for period,s in [('all',a),('early',a[a.date<cut]),('late',a[a.date>=cut])]:
  for side,z in s.groupby('side'):
   for y in ['held','react','turn']:
    c=z[z[k]==0].groupby(keys)[y].mean().rename('control')
    m=z[z[k]==1].join(c,on=keys).dropna(subset=['control']).copy()
    if not len(m):continue
    m['diff']=m[y]-m.control
    t=m.groupby('code')['diff'].agg(['sum','size']).to_numpy()
    r=t[rng.integers(len(t),size=(3000,len(t)))].sum(axis=1)
    rows.append([k,period,side,y,len(m),len(t),100*m[y].mean(),100*m.control.mean(),100*m['diff'].mean(),*np.percentile(100*r[:,0]/r[:,1],[2.5,97.5])])
 return rows
with ThreadPoolExecutor(3) as pool:rows=sum(pool.map(research,['big','top','leader']),[])
w=pd.DataFrame(rows,columns='factor period side effect n stocks rate control delta low high'.split()).round(2)
w.to_csv('weights.csv',index=False);print(w[w.period=='all'].to_string(index=False))
days=sorted(d.loc[d.date>='2026-01-01','date'].unique())
x=d[d.date>='2026-01-01'].groupby('code').date.agg(['min','max','size']).reindex(json.load(open('codes.json')))
x['missing_internal']=[sum(lo<=t<=hi for t in days)-n if pd.notna(lo) else None for lo,hi,n in x.values]
x.to_csv('audit.csv')
print('dates',days[0],days[-1],len(days),'stocks',x['size'].count(),'full',sum(x['size']==len(days)),'events',len(a))
