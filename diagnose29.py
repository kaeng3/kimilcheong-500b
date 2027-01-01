"""Read-only study export. Never write trading, site or account data."""
import concurrent.futures as cf, datetime as dt, json, os, time, re
from pathlib import Path
from scan import market_rows
from collect_leader_minutes import request
from collect_integrated_daily import fetch_days,RateLimiter
def read(p,fallback=None):
    return json.loads(Path(p).read_text()) if Path(p).is_file() else fallback
def dump(p,x):
    Path(p).write_text(json.dumps(x,ensure_ascii=False,separators=(',',':')))
if __name__=='__main__':
    root=Path('integrated/box-history')
    index=read(root/'index.json')
    date=index['date']; end=dt.date.fromisoformat(date)
    stocks,errors=market_rows()
    if errors or len(stocks)<2400: raise ValueError("incomplete listing")
    data={}
    for r in stocks:
        c=r['itemCode']
        obj=read(root/(c+'.json'),{})
        rows=[[t,*[int(a[k]) for k in ('open','high','low','close','volume','value')]] for t,a in sorted(obj.get('raw',{}).items()) if t<=date]
        data[c]=dict(name=r['stockName'],market=r['market'],b=rows[-125:],basic={k:str(r[k]) for k in ('marketValue','listedSharesCount','per','pbr','eps','dividendYieldRatio','localTradedAt','industryCode','industryName') if r.get(k) is not None})
    out=Path('study29');out.mkdir(exist_ok=True)
    target=dict(date=date,stocks=data,news=read('daily-news.json',{}))
    dump(out/'study.json',target)
    print('listing',len(data),'cached',sum(bool(v['b']) for v in data.values()),flush=True)
    key=os.environ['KIS_APP_KEY'];secret=os.environ['KIS_APP_SECRET']
    for attempt in range(3):
        try:
            token=request('/oauth2/tokenP',{'content-type':'application/json'},body=dict(grant_type='client_credentials',appkey=key,appsecret=secret))['access_token'];break
        except Exception:
            if attempt==2:raise
            time.sleep(35)
    h={'authorization':'Bearer '+token,'appkey':key,'appsecret':secret,'custtype':'P','content-type':'application/json'}
    def get(c,kind):
        if kind=='company':
            path='search-stock-info';tr='CTPF1002R';params=dict(PRDT_TYPE_CD='300',PDNO=c)
        else:
            path='news-title';tr='FHKST01011800'
            params=dict(FID_NEWS_OFER_ENTP_CODE='',FID_COND_MRKT_CLS_CODE='',FID_INPUT_ISCD=c,FID_TITL_CNTT='',FID_INPUT_DATE_1='',FID_INPUT_HOUR_1='',FID_RANK_SORT_CLS_CODE='',FID_INPUT_SRNO='')
        j=request('/uapi/domestic-stock/v1/quotations/'+path,dict(h,tr_id=tr),params)
        if j.get('rt_cd')!='0':raise ValueError('KIS rejected '+kind+' '+str(j.get('msg_cd')))
        return j.get('output',[])

    for c in ['005930','053800','263860']:
        for kind in ['company','news']:
            try:
                y=get(c,kind)
                if kind=='company':
                    if isinstance(y,list):y=y[0]
                    print(c,kind,'code',repr(y.get('pdno')),'name',repr(y.get('prdt_name')))
                else:
                    print(c,kind,type(y),len(y),[(z['data_dt'],z['iscd1']) for z in y[:3]])
            except Exception as ex: print(c,kind,type(ex).__name__,str(ex)[:65] if type(ex) is ValueError else '')
