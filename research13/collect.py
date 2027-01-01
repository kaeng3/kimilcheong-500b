import os,json,csv,datetime as dt,concurrent.futures,sys
from pathlib import Path
D=Path(__file__).resolve().parent
sys.path.insert(0,str(D.parent))
from collect_integrated_daily import fetch_days, request
key=os.environ['KIS_APP_KEY'];secret=os.environ['KIS_APP_SECRET']
try:
 t=request('/oauth2/tokenP',{'content-type':'application/json'},body={'grant_type':'client_credentials','appkey':key,'appsecret':secret})['access_token']
except Exception:raise SystemExit('KIS authentication unavailable') from None
h={'authorization':'Bearer '+t,'appkey':key,'appsecret':secret,'tr_id':'FHKST03010100','custtype':'P','content-type':'application/json'}
def get(c):
 a={};start=dt.date(2025,7,1);end=dt.date(2026,12,30)
 while start<=end:
  last=min(start+dt.timedelta(days=119),end)
  try:a.update(fetch_days(h,c,start,last))
  except Exception:return c,{},False
  start=last+dt.timedelta(days=1)
 return c,a,True
codes=json.load(open(D/'codes.json')); assert len(set(codes))==393
failed=[]
with open(D/'daily.csv','w') as f,concurrent.futures.ThreadPoolExecutor(4) as pool:
 w=csv.writer(f);w.writerow('code date open high low close volume value signal'.split())
 for i,(c,a,ok) in enumerate(pool.map(get,codes)):
  if not ok or not a:failed.append(c)
  prev=None
  for day,r in sorted(a.items()):
   o,hi,l,k,v,m=[r[j] for j in 'open high low close volume value'.split()]
   sig=500 if prev and hi*100>=115*prev and hi*100>=115*l and k*100>=109*o and m>=50000000000 else 0
   w.writerow([c,day,o,hi,l,k,v,m,sig]);prev=k
  if i%40==0:print('processed',i+1,flush=True)
  if i==19 and len(failed)==20:raise SystemExit('No KIS data')
print('Missing',len(failed),failed)
if len(failed)>30:raise SystemExit("Incomplete collection")
print("Verified symbols",len(codes)-len(failed))
