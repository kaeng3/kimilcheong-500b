from pathlib import Path
import os,subprocess,json,pandas as pd,numpy as np
os.chdir(Path(__file__).resolve().parent)
subprocess.run(['node','build.cjs'],check=True)
d=pd.read_csv('daily.csv',dtype={'code':str}).sort_values(['code','date'])
assert not d.duplicated(['code','date']).any()
g=pd.read_csv('extended.csv',dtype={'code':str}).query("standard==1 and date>='2026-01-01'").copy()
d['avg']=d.groupby('code').value.transform(lambda s:s.rolling(20).mean())
d['rank']=d.groupby('date').avg.rank(pct=True)
d['q']=np.ceil(d['rank']*5)
d['jump']=d.groupby('code').close.pct_change()
d['large']=pd.cut(d.value/1e8,[-1,500,1000,3000,np.inf],right=False,labels=['<500','500-999','1000-2999','3000+'])
d['vol']=d.groupby('code').jump.transform(lambda x:x.rolling(20).std())
d['bucket']=np.ceil(d.groupby('date').vol.rank(pct=True)*5)
d['leader']=-1
for _,theme,codes in json.load(open('t.json'))[:-2]:
 z=d[d.code.isin(codes)&(d.value>0)]
 group=z.groupby('date').value
 ok=group.transform('size')>=5
 idx=z.index[ok]
 d.loc[idx,'leader']=np.maximum(d.loc[idx,'leader'],(group.rank(ascending=False,method='min')[ok]==1).astype(int))
d['observed']=d.date
if Path('selected.csv').exists():
 p=pd.read_csv('selected.csv',dtype={'code':str})
 d['selected']=[int((x,c) in set(zip(p.day,p.code))) if x in set(p.day) else -1 for x,c in zip(d.date,d.code)]
else:d['selected']=-1
cols='observed avg q large value leader jump bucket selected'.split()
d[cols]=d.groupby('code')[cols].shift()
a=g.merge(d[['code','date']+cols])
a['strong']=((a.leader==1)&(a.jump>=.05)).astype(int)
a.to_csv('events.csv',index=False)
out=[]
for k in ['q','large','leader','strong','selected']:
 for (side,b),v in a.groupby(['side',k],observed=True):
  out.append([k,side,b,len(v),v.code.nunique(),v.fail.sum(),100*v.fail.mean(),100*v.react.mean()])
r=pd.DataFrame(out,columns='feature side group n stocks fails fail_pct react_pct'.split()).round(2)
r.to_csv('summary.csv',index=False)
print(d.date.min(),d.date.max(),a.date.min(),a.date.max(),len(a));print(r.to_string(index=False))
out=[]
for side,z in a[a.leader>=0].groupby('side'):
 for by in [['code'],['q','bucket','date'],['code','q']]:
  ctrl=z[z.leader==0].groupby(by)[['fail','react']].mean().rename(columns={'fail':'cf','react':'cr'})
  m=z[z.leader==1].join(ctrl,on=by).dropna(subset=['cf'])
  out.append([side,'+'.join(by),len(m),m.code.nunique(),*[100*m[k].mean() for k in ['fail','cf','react','cr']]])
pd.DataFrame(out,columns='side match n stocks fail control_fail react control_react'.split()).round(2).to_csv('matched.csv',index=False)
v=a.merge(d[['date','code','low','high','open','close']],on=['date','code'])
v['overshoot']=np.where(v.side=='R',v.high-v.level,v.level-v.low)/v.level
v['near']=(v.overshoot<=.0075).astype(int)
v['turn']=v.near*v.react
v['back']=np.where(v.side=='R',v.close<v.level,v.close>v.level).astype(int)
v['period']=np.where(v.date<'2026-12','prior','dec')
out=[]
for period,z in [('all',v),*v.groupby('period')]:
 for side,y in z[z.leader>=0].groupby('side'):
  for by in [['code'],['q','bucket','date']]:
   cols=['near','turn','back','react','fail']
   ctrl=y[y.leader==0].groupby(by)[cols].mean().add_prefix('c_')
   m=y[y.leader==1].join(ctrl,on=by).dropna(subset=['c_near']).copy()
   rng=np.random.default_rng(13)
   for col in cols:
    m['diff']=m[col]-m['c_'+col]
    t=m.groupby('code')['diff'].agg(['sum','size']).to_numpy()
    if not len(t):continue
    r=t[rng.integers(len(t),size=(3000,len(t)))].sum(axis=1)
    out.append([period,side,'+'.join(by),col,len(m),len(t),100*m[col].mean(),100*m['c_'+col].mean(),100*m['diff'].mean(),*np.percentile(100*r[:,0]/r[:,1],[2.5,97.5])])
pd.DataFrame(out,columns='period side match measure n stocks leader other delta_pp low high'.split()).round(2).to_csv('precision.csv',index=False)
v.groupby(['side','q'])[['near','turn','react','fail']].mean().round(4).to_csv('liquidity.csv')
d.groupby('code').date.agg(['min','max','size']).to_csv('coverage.csv')
