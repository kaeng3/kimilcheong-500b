"""Assemble the Pages UI from existing public scanner outputs only."""
from pathlib import Path
import gzip,json,sys,re,subprocess,os,signal
root=Path(__file__).resolve().parent
sys.path.insert(0,str(Path.cwd()))
def read(p,default=None):
    return json.loads(Path(p).read_text()) if Path(p).is_file() else default
def route_legacy_pages(out):
    """Keep the standalone legacy box chart. Retire only generated page views."""
    routes = {
        'scanner.html': 'r',
        'leaders.html': 'leaders',
        'leader-roles.html': 'leaders',
        'themes.html': 'c',
        'theme-charts.html': 'c',
        'watchlist.html': 'u',
    }
    for page, tab in routes.items():
        dest = './#' + tab
        (out/page).write_text(
            '<!doctype html><html lang="ko"><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>김일청 500B</title>'
            f'<meta http-equiv="refresh" content="0;url={dest}">'
            f'<a href="{dest}">김일청 500B 열기</a></html>', encoding='utf-8')
    # Keep the existing chart, session and code handling. Remove obsolete watchlist actions.
    box = out/'box-levels.html'
    if box.is_file():
        html = box.read_text(encoding='utf-8')
        html = re.sub(r'<a\b[^>]*href="watchlist\.html"[^>]*>[^<]*</a>', '', html)
        html = html.replace('href="leaders.html"', 'href="./#leaders"')
        html = html.replace('box-levels.js?v=20261217-news', 'box-levels.js?v=box44')
        box.write_text(html, encoding='utf-8')
        script = out/'box-levels.js'
        js = script.read_text(encoding='utf-8')
        js = re.sub(r"(?m)^ *\$\('boxWatchAdd'\)\.href = [^\n]*$", "", js)
        script.write_text(js, encoding='utf-8')
    loader = out/'market31/load.js'
    if loader.exists():
        loader.write_text(loader.read_text().replace(' · <a href="scanner.html">기존 조회 화면</a>', ''))


def build():
    idx=read('integrated/box-history/index.json')
    date=idx['date']
    version=os.getenv('GITHUB_SHA','local')[:10]+os.getenv('GITHUB_RUN_ID','')
    feed=dict(date=date,version=idx['checked_at'],markets={},selections={},themes=[],news=read('daily-news.json',{}))
    directory=dict(read('stocks.json'))
    directory.update(dict(idx['stocks']))
    markets=read(root/'markets.json')
    profiles={}
    def stop_listing(*_):
        raise SystemExit('listing timed out')
    signal.signal(signal.SIGALRM,stop_listing)
    signal.alarm(140)
    try:
        from scan import market_rows
        rows,errors=market_rows()
        if not errors and len(rows)>2400:
            directory={r['itemCode']:r['stockName'] for r in rows}
            for r in rows:
                c=r['itemCode'];markets[c]=r['market']
                profiles[c]={k:str(r[k]) for k in ('marketValue','localTradedAt','listedSharesCount','industryName') if r.get(k)}
    except (Exception,SystemExit) as e:print('listing fallback',type(e).__name__)
    finally:signal.alarm(0)
    for key,base in [('UN','integrated/'),('KRX','')]:
        records={}
        x=read(base+'latest.json')
        md=x['date']
        if key=='UN' and md!=date:raise ValueError('UN snapshot date mismatch')
        feed['markets'][key]=dict(date=md,asof=x['as_of'],items=records,partial=not x.get('complete',True) or bool(x.get('provisional')))
        for kind,path in [('500B','latest.json'),('150B','150b.json')]:
            x=read(base+path)
            if x['date']!=md:
                feed['markets'][key]['partial']=True;continue
            if x.get('partial') or x.get('provisional'):feed['markets'][key]['partial']=True
            for r in x['rows']:
                if r['status']!='match' or r.get('date')!=md or not r.get('previous_close'):continue
                row={k:r[k] for k in ['name','open','high','low','close','volume','value','previous_close']}
                bars=[b[:6] for b in r.get('bars',[])[-125:] if b[0]<md]
                bars.append([md,*[r[k] for k in ('open','high','low','close','volume')]])
                row.update(signal=kind,bars=bars)
                records.setdefault(r['code'],row)
    stocks={}
    for c,name in directory.items():
        if not re.fullmatch('[0-9A-Z]{6}',c) or c not in markets:continue
        hist=read('integrated/box-history/'+c+'.json',{})
        bars=[]
        for t,a in sorted(hist.get('raw',{}).items())[-125:]:
            if t>date:continue
            o,h,l,k,v,m=[int(a[p]) for p in ('open','high','low','close','volume','value')]
            if 0<l<=min(o,k)<=max(o,k)<=h and v>=0:bars.append([t,o,h,l,k,v,m])
        row=dict(name=name,market=markets[c],b=bars,basic=profiles.get(c,{}))
        if not bars:
            reg=read('box-history/'+c+'.json',{})
            row.update(source='정규장 공개 일봉',b=[b[:6] for b in reg.get('bars',[])[-125:] if b[0]<=date and all(isinstance(x,(int,float)) for x in b[1:6]) and 0<b[3]<=min(b[1],b[4])<=max(b[1],b[4])<=b[2] and b[5]>=0])
        stocks[c]=row
    feed['study']=dict(date=date,version=idx['checked_at'],stocks=stocks)
    for p in sorted(Path('integrated/leader-history').glob('*.json'))[-125:]:
        if '2026-12-30'<=p.stem<=date:
            feed['selections'][p.stem]=read(p)['leaders']
    for t in read('themes.json')['themes']:
        feed['themes'].append([t['group'],t['name'],t['members'],[[q.get('stage',''),q.get('name',''),[[z['code'],z.get('role','')] for z in q.get('items',[]) if z.get('code')]] for q in t.get('processes') or []]])
    print('Public data',date,len(stocks),len(profiles),[len(m['items']) for m in feed['markets'].values()],len(feed['themes']))
    target=Path('_site/market31');target.mkdir(parents=True,exist_ok=True)
    out=target.parent
    (out/'index.html').write_text((root/'index.html').read_text().replace('BUILD31',version))
    for name in ['ui.js','join.js','load.js']:
        (target/name).write_text((root/name).read_text().replace('BUILD31',version))
    route_legacy_pages(out)
    (target/'version.json').write_text(json.dumps(dict(version=version)))
    seed=json.loads(gzip.decompress((root/'history.gz').read_bytes()))
    (target/'market.bin').write_bytes(gzip.compress(json.dumps([seed,feed],ensure_ascii=False,separators=(',',':'),allow_nan=False).encode(),compresslevel=5))
    subprocess.run(['node',str(root/'check.cjs')],check=True)
if __name__=='__main__':build()
