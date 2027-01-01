from pathlib import Path
import pandas as pd,numpy as np,os
os.chdir(Path(__file__).resolve().parent)
a=pd.read_csv('events.csv',dtype={'code':str})
d=pd.read_csv('daily.csv',dtype={'code':str})
a=a.merge(d[['code','date','high','low']],on=['code','date'])
a=a[a.leader>=0].copy()
a['turn']=a.react*(np.where(a.side=='S',a.level-a.low,a.high-a.level)<=a.level*.0075)
a['big']=a.value>=100000000000
out=[]
for label,b in [('all',a),('early',a[a.date<'2026-07']),('late',a[a.date>='2026-07'])]:
 for (s,k),z in b.groupby(['side','big']):
  by=['date','q','bucket']
  ctrl=z[z.leader==0].groupby(by)[['react','turn','fail']].mean().add_prefix('c_')
  m=z[z.leader==1].join(ctrl,on=by).dropna(subset=['c_react'])
  for field in ['react','turn','fail']:
   out.append([label,s,int(k),field,len(m),m.code.nunique(),100*m[field].mean(),100*m['c_'+field].mean(),100*(m[field]-m['c_'+field]).mean()])
pd.DataFrame(out,columns='period side big measure n stocks leader other delta'.split()).round(2).to_csv('joint.csv',index=False)
