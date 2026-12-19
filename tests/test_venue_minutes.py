import unittest
from unittest.mock import patch
from venue_minutes import fallback,session,query

class VenueTests(unittest.TestCase):
    def build(self,after=True,nx=False,ambiguous=False):
        j={f"090{i}00":(100,100,100,100,1,100*(i+1)) for i in range(5)}
        n={}
        if after:j['195900']=(100,100,100,100,1,600)
        if nx:n['090000' if ambiguous else '080000']=(101,101,101,101,1,101)
        d=dict(open=101 if nx else 100,high=101 if nx else 100,low=100,close=100,volume=len(j)+len(n),value=len(j)*100+len(n)*101)
        with patch('venue_minutes.query',side_effect=[(j,[],[]),(n,[],[])]) as m:
            result=fallback({},'2026-12-18','115440',d)
            self.assertEqual([x.args[-1] for x in m.call_args_list],['J','NX'])
            return result
    def test_extended(self):
        self.assertTrue(self.build()['priceLevelsEligible'])
    def test_no_extended(self):
        self.assertFalse(self.build(False)['priceLevelsEligible'])
    def test_both(self):
        a=self.build(nx=True)
        self.assertTrue(a['priceLevelsEligible'])
        self.assertEqual(sum(b['value'] for b in a['bars']),701)
    def test_ambiguous(self):
        with self.assertRaises(ValueError):self.build(nx=True,ambiguous=True)
    def test_sessions(self):
        self.assertEqual([session(t) for t in ['083000','153000','154000','160000','195900']],['preClose','regular','postClose','after','after'])
    @patch('venue_minutes.time.sleep')
    @patch('venue_minutes.request',return_value={'rt_cd':'0','output2':[]})
    def test_start_at_20(self,m,sleep):
        query({},'2026-12-18','115440','J')
        self.assertEqual(m.call_args_list[0].args[2]['FID_INPUT_HOUR_1'],'200000')
