"""No network. Validate joins, stale data protection, and failed refresh behavior."""
import tempfile,os,types,sys,json,runpy
from pathlib import Path
from unittest.mock import patch
source=Path(__file__).resolve().parent/'sync_study29.py'
def test():
    entered=os.getcwd()
    try:
        with tempfile.TemporaryDirectory() as tmp:
            os.chdir(tmp);root=Path('integrated/box-history');root.mkdir(parents=True)
            out=Path('study29/study.json')
            def index(ver): (root/'index.json').write_text(json.dumps({'date':'2026-12-30','checked_at':ver}))
            index('a')
            stocks=[dict(itemCode=str(100000+i),stockName='테스트'+str(i),market='KOSPI') for i in range(2400)]
            limits=types.SimpleNamespace(wait=lambda:None)
            def request(path,h,params=None,body=None):
                if body:return {'access_token':'mock'}
                if path.endswith('stock-info'):
                    return {'rt_cd':'0','output':dict(pdno=('00000A' if int(params['PDNO'])%2 else '')+params['PDNO'],prdt_name='test')}
                c=params['FID_INPUT_ISCD']
                return {'rt_cd':'0','output':[dict(iscd10=c,data_dt='20261229',hts_pbnt_titl_cntt='관련 뉴스'),dict(iscd1='999999',data_dt='20261230',hts_pbnt_titl_cntt='다른 종목'),dict(iscd1=c,data_dt='20270102',hts_pbnt_titl_cntt='미래 기사')]}
            def fakebars(h,c,a,b):return {'2026-12-30':dict(open=100,high=101,low=90,close=99,volume=348,value=35500)}
            kis=types.SimpleNamespace(RateLimiter=lambda _:limits,fetch_days=fakebars)
            modules={'scan':types.SimpleNamespace(market_rows=lambda:(stocks,[])),'collect_integrated_daily':kis,'collect_leader_minutes':types.SimpleNamespace(request=request)}
            with patch.dict(sys.modules,modules),patch.dict(os.environ,{'KIS_APP_KEY':'mock','KIS_APP_SECRET':'mock','FORCE_STUDY':''}):
                def run():runpy.run_path(str(source),run_name='__main__')
                run();saved=out.read_bytes();one=json.loads(saved)['stocks']['100000']
                assert one['titles']==[['20261229','','관련 뉴스']]
                assert one['company']['prdt_name']=='test'
                try:run()
                except SystemExit as e:assert e.code==0
                else:raise AssertionError('second run should skip')
                index('b')
                kis.fetch_days=lambda *args:{}
                try:run()
                except RuntimeError as e:assert 'coverage' in str(e)
                else:raise AssertionError('bad data accepted')
                assert saved==out.read_bytes()
    finally:os.chdir(entered)
if __name__=='__main__':test();print('PASS')
