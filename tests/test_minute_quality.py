import copy
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from minute_quality import usable
from collect_leader_minutes import collect
from build_leader_research import cumulative

FIXTURE=Path(__file__).parent/'fixtures/un-2026-12-18.json'
CASES=json.loads(FIXTURE.read_text())
GOOD=next(x for x in CASES if x['archive']['code']=='032190')

def checked(x):
    d=x['archive']
    return usable(d,d['code'],d['date'],x['daily'])

def response(*times):
    return {'rt_cd':'0','output2':[{'stck_bsop_date':'20261218','stck_cntg_hour':t,'stck_oprc':'100','stck_hgpr':'100','stck_lwpr':'100','stck_prpr':'100','cntg_vol':'10','acml_tr_pbmn':'1000'} for t in times]}

class MinuteQualityTests(unittest.TestCase):
    def test_actual_12(self):
        self.assertEqual({x['archive']['code'] for x in CASES if checked(x)},{'032190','456160','458870','397030'})
    def test_forged_reconciled(self):
        x=copy.deepcopy(next(x for x in CASES if x['archive']['code']=='115440'))
        x['archive']['status']='reconciled'
        x['archive']['coverage'].update(volumeRatio=1,valueRatio=1)
        self.assertFalse(checked(x))
    def test_forged_totals(self):
        x=copy.deepcopy(GOOD); x['daily']['value']*=2
        self.assertFalse(checked(x))
    def test_duplicate_bucket(self):
        x=copy.deepcopy(GOOD); x['archive']['bars'][1]['time']=x['archive']['bars'][0]['time']
        self.assertFalse(checked(x))
    def test_missing_bad_metadata_and_bar(self):
        for field,val in [('probe',True),('source','KIS KRX'),('status','partial'),('close',1),('bars',[None]),('coverage',None)]:
            x=copy.deepcopy(GOOD); x['archive'][field]=val; self.assertFalse(checked(x),field)
        d=GOOD['archive']; self.assertFalse(usable(d,'wrong',d['date'],GOOD['daily']))
        self.assertFalse(usable(d,d['code'],'2026-12-17',GOOD['daily']))
        self.assertFalse(usable(d,d['code'],d['date'],None))
    def test_cumulative_real_archives(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            for x in CASES:
                d=x['archive']; c=d['code']; day=d['date']; p=root/'intraday'/c/(day+'.json')
                p.parent.mkdir(parents=True);p.write_text(json.dumps(d))
                h=root/'box-history'/(c+'.json');h.parent.mkdir(exist_ok=True);h.write_text(json.dumps({'raw':{day:x['daily']}}))
                out=cumulative(c,day,{},root)
                self.assertEqual(out['sessions'],int(checked(x)))
                self.assertEqual(bool(out['zones']),checked(x))
    @patch('collect_leader_minutes.time.sleep')
    @patch('collect_leader_minutes.request')
    def test_retry_duplicate_and_empty(self,request,sleep):
        request.side_effect=[response('195900'),response('195900'),response(),response('195800','080000')]
        diagnostic={}; rows=collect({},'115440','20261218','UN',480,1200,diagnostic)
        self.assertEqual([r['time'] for r in rows],['080000','195800','195900'])
        self.assertEqual([c.args[2]['FID_INPUT_HOUR_1'] for c in request.call_args_list],['200000','195800','195800','195800'])
        self.assertEqual(diagnostic['stop'],'start_reached')
    @patch('collect_leader_minutes.time.sleep')
    @patch('collect_leader_minutes.request',return_value=response('195900'))
    def test_permanent_stall(self,request,sleep):
        diag={}; rows=collect({},'115440','20261218','UN',480,1200,diag)
        self.assertEqual(len(rows),1); self.assertEqual(diag['stop'],'no_progress');self.assertEqual(diag['calls'],13)
    @patch('collect_leader_minutes.time.sleep')
    @patch('collect_leader_minutes.request')
    def test_transport_retry(self,request,sleep):
        request.side_effect=[RuntimeError('temporary'),response('080000')]
        diag={}; self.assertEqual(len(collect({},'115440','20261218','UN',480,1200,diag)),1)
        self.assertEqual(diag['pages'][0]['error'],'RuntimeError')

    @patch('collect_integrated_minutes.fallback',side_effect=ValueError('offline'))
    @patch('collect_integrated_minutes.collect',return_value=[])
    @patch('collect_integrated_minutes.request',return_value={'access_token':'mock'})
    def test_collector_all_failed_report_and_retains_valid(self,request,collect_mock,venue_mock):
        import os
        import collect_integrated_minutes as collector
        from scan import evaluate
        old_cwd=Path.cwd()
        d=GOOD['archive']; daily=GOOD['daily']; date=d['date']; code=d['code']
        row=dict(code=code,date=date,previous_close=daily['low'],**daily)
        self.assertTrue(all(evaluate(row)['gates']))
        with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ,{'KIS_APP_KEY':'mock','KIS_APP_SECRET':'mock'}):
            try:
                os.chdir(tmp); root=Path('integrated');root.mkdir()
                (root/'latest.json').write_text(json.dumps({'date':date,'rows':[row]}))
                (root/'150b.json').write_text(json.dumps({'date':date,'rows':[]}))
                collector.main()
                report=json.loads((root/'minute-report.json').read_text())
                self.assertEqual(report['failed'],1);self.assertFalse(report['complete'])
                p=root/'intraday'/code/(date+'.json');p.parent.mkdir(parents=True);p.write_text(json.dumps(d))
                original=p.read_bytes()
                collector.main()
                report=json.loads((root/'minute-report.json').read_text())
                self.assertTrue(report['complete']);self.assertTrue(report['results'][0]['retained']);self.assertEqual(p.read_bytes(),original)
            finally: os.chdir(old_cwd)

    @patch('collect_leader_minutes.time.sleep')
    @patch('collect_leader_minutes.request')
    def test_history_option_still_rejects_wrong_date(self,request,sleep):
        data=response('080000','195900');data['output2'][1]['stck_bsop_date']='20261217'
        request.return_value=data
        rows=collect({},'115440','20261218','UN',480,1200,past_data="Y")
        self.assertEqual([r['time'] for r in rows],['080000'])
        self.assertEqual(request.call_args.args[2]['FID_PW_DATA_INCU_YN'],'Y')
