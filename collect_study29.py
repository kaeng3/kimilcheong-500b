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
        if j.get('rt_cd')!='0':raise ValueError('KIS rejected '+kind)
        return j.get('output',[])
    def update(c):
        row=data[c]
        if row['b'] and row['b'][-1][0]==date:return
        try:
            inc=fetch_days(dict(h,tr_id='FHKST03010100'),c,end-dt.timedelta(days=150),end)
            bars={z[0]:z for z in row['b']}
            bars.update({t:[t,*[a[k] for k in ('open','high','low','close','volume','value')]] for t,a in inc.items()})
            row['b']=sorted(bars.values())[-125:]
        except Exception:pass
    with cf.ThreadPoolExecutor(4) as pool:list(pool.map(update,data))
    dump(out/'study.json',target)
    print('bars',sum(bool(v['b']) for v in data.values()),flush=True)
    limiter=RateLimiter(.115)
    def details(c):
        row=data[c]
        for kind in ('company','news'):
            for attempt in range(3):
                try:
                    limiter.wait()
                    y=get(c,kind)
                    if kind=='company':
                        if isinstance(y,list):y=y[0]
                        if not y or y.get('pdno',c).strip()!=c: raise ValueError()
                        row['company']={k:str(y[k]).strip() for k in ('prdt_name','prdt_eng_name','lstg_stqt','papr','scts_mket_lstg_dt','kosdaq_mket_lstg_dt','idx_bztp_lcls_cd_name','idx_bztp_mcls_cd_name','idx_bztp_scls_cd_name','std_idst_clsf_cd_name') if y.get(k)}
                    else:
                        if not isinstance(y,list):raise TypeError()
                        found=[]
                        for z in y:
                            t=z.get('data_dt','').strip()
                            headline=z.get('hts_pbnt_titl_cntt','').strip()
                            if not re.fullmatch(r'20\d{6}',t) or t>date.replace('-','') or not headline:continue
                            if c not in [str(z.get('iscd'+str(i),'')).strip() for i in range(1,6)]:continue
                            found.append((t,z.get('data_tm',''),headline))
                        row['titles']=sorted(set(found),reverse=True)[:8]
                    break
                except Exception:time.sleep(attempt+1)
        return c
    with cf.ThreadPoolExecutor(6) as pool:
        for i,c in enumerate(pool.map(details,data),1):
            if i%250==0:print('profiles',i,flush=True)
    dump(out/'study.json',target)
    print('companies',sum(bool(v.get('company')) for v in data.values()),'news responses',sum('titles' in v for v in data.values()),'with titles',sum(bool(v.get('titles')) for v in data.values()))
