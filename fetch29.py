"""Read-only study export. Never write trading, site or account data."""
import concurrent.futures as cf, datetime as dt, json, os, time, re
from pathlib import Path
from scan import market_rows
from collect_leader_minutes import request
from collect_integrated_daily import fetch_days,RateLimiter
import http.client, urllib.parse,threading
local29=threading.local()
def public29(path,headers,params):
    if not path.startswith('/uapi/domestic-stock/v1/quotations/'):
        raise ValueError('unsupported price lookup')
    if not getattr(local29,'conn',None):
        local29.conn=http.client.HTTPSConnection('openapi.koreainvestment.com',9443,timeout=12)
    try:
        local29.conn.request('GET',path+'?'+urllib.parse.urlencode(params),headers=headers)
        r=local29.conn.getresponse()
        body=r.read()
        if r.status!=200: raise RuntimeError('HTTP '+str(r.status))
        return json.loads(body)
    except Exception:
        local29.conn.close()
        local29.conn=None
        raise RuntimeError('public lookup failed') from None

def regular29(code,day):
    from scan import get_json
    import datetime
    data={}
    for page in range(1,8):
        x=get_json(f'https://m.stock.naver.com/front-api/stock/domestic/price/list?code={code}&exchangeType=KRX&page={page}&pageSize=20')['result']
        before=len(data)
        for r in x.get('items',[]):
            t=r['tradingDateKst']
            datetime.date.fromisoformat(t)
            vals=[int(r[k]) for k in ('openingPrice','highPrice','lowPrice','regularMarketClosingPrice','tradingVolume')]
            o,h,l,c,v=vals
            if t<=day and 0<l<=min(o,c)<=max(o,c)<=h and v>=0:data[t]=[t,*vals]
        if len(data)==before or len(data)>=125 or not x.get('hasNext'):break
    return sorted(data.values())[-125:]

def read(p,fallback=None):
    return json.loads(Path(p).read_text()) if Path(p).is_file() else fallback
def dump(p,x):
    final=Path(p)
    tmp=final.with_suffix('.json.tmp')
    with tmp.open('w',encoding='utf-8') as f:
        json.dump(x,f,ensure_ascii=False,allow_nan=False,separators=(',',':'))
        f.flush()
        os.fsync(f.fileno())
    tmp.replace(final)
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
    dest=out/'study.json'
    previous=read(dest,{})
    if previous.get('date','')>date:raise ValueError("stale index")
    if previous.get('version')==index.get('checked_at') and index.get('checked_at') and previous.get('news')==target['news'] and not os.getenv('FORCE_STUDY'):
        print('current, nothing to refresh')
        raise SystemExit(0)
    target['version']=index.get('checked_at')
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
        j=public29('/uapi/domestic-stock/v1/quotations/'+path,dict(h,tr_id=tr),params)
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
        if not row['b'] and ('X클래스' in row['name']):
            try:
                b=regular29(c,date)
                if b and b[-1][0]==date:
                    row.update(b=b,source='네이버 KRX 정규장')
            except Exception:pass
    with cf.ThreadPoolExecutor(4) as pool:list(pool.map(update,data))
    print('bars',sum(bool(v['b']) for v in data.values()),flush=True)
    limiter=RateLimiter(.085)
    def details(c):
        row=data[c]
        for kind in ('company','news'):
            if kind=='company':
                old=previous.get('stocks',{}).get(c,{})
                if old.get('name')==row['name'] and old.get('company') and old.get('company_date') and (end-dt.date.fromisoformat(old['company_date'])).days<7:
                    row.update(company=old['company'],company_date=old['company_date'])
                    continue
            for attempt in range(3):
                try:
                    limiter.wait()
                    y=get(c,kind)
                    if kind=='company':
                        if isinstance(y,list):y=y[0]
                        if not y or str(y.get('pdno','')).strip() not in (c,'A'+c,'00000A'+c): raise ValueError()
                        row['company_date']=date
                        row['company']={k:str(y[k]).strip() for k in ('prdt_name','prdt_eng_name','lstg_stqt','papr','scts_mket_lstg_dt','kosdaq_mket_lstg_dt','idx_bztp_lcls_cd_name','idx_bztp_mcls_cd_name','idx_bztp_scls_cd_name','std_idst_clsf_cd_name') if y.get(k)}
                    else:
                        if not isinstance(y,list):raise TypeError()
                        found=[]
                        for z in y:
                            t=z.get('data_dt','').strip()
                            headline=z.get('hts_pbnt_titl_cntt','').strip()
                            if not re.fullmatch(r'20\d{6}',t) or t>date.replace('-','') or not headline:continue
                            if c not in [str(z.get('iscd'+str(i),'')).strip() for i in range(1,11)]:continue
                            found.append((t,z.get('data_tm',''),headline))
                        row['titles']=sorted(set(found),reverse=True)[:8]
                    break
                except Exception:time.sleep(attempt+1)
        return c
    def checkpoint(i):
        n=sum(bool(v.get('company')) for v in data.values())
        m=sum('titles' in v for v in data.values())
        count=sum(bool(v.get('titles')) for v in data.values())
        print(i, 'processed, profile',n,'news response',m,'with news',count,flush=True)
        if i%500==0 or i>=len(data):dump(out/'partial.json',target)
    with cf.ThreadPoolExecutor(10) as pool:
        for i,c in enumerate(pool.map(details,data),1):
            if i%250==0 or i in (25,len(data)):checkpoint(i)
    print('companies',sum(bool(v.get('company')) for v in data.values()),'news responses',sum('titles' in v for v in data.values()),'with titles',sum(bool(v.get('titles')) for v in data.values()))

    for k,ok in {
        'bars':lambda r:r['b'] and r['b'][-1][0]==date,
        'company':lambda r:r.get('company'),
        'news':lambda r:'titles' in r,
    }.items():
        if sum(bool(ok(r)) for r in data.values())<len(data)*.98:
            raise RuntimeError(k+' coverage inadequate, retained previous output')
    if not any(r.get('titles') for r in data.values()):raise RuntimeError('no linked news')
    if read(root/'index.json').get('checked_at')!=target['version']:raise RuntimeError('source changed, retry')
    dump(dest,target)
