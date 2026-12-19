import unittest
from follow_analysis import analyze_selection

class SelectionAnalysisTests(unittest.TestCase):
    def setUp(self):
        self.days=[f"2026-12-{d}" for d in (17,18,21,22,23,24)]
        self.data={d:dict(volume=60,low=100,close=105,high=110) for d in self.days}
        self.data[self.days[0]]=dict(volume=100,low=90,close=108,high=120)

    def run_for(self,i):
        return analyze_selection(self.days[0],self.days[i],self.days,self.data)

    def test_first_session_is_not_a_pattern(self):
        self.assertIsNone(self.run_for(0))
        r=self.run_for(1)
        self.assertEqual(r['status'],'횡보 판단 대기')
        self.assertEqual(r['sessions'],1)
        self.assertEqual(r['volumeChangePct'],-40)
        self.assertEqual(r['closeChangePct'],-2.78)
        self.assertEqual(r['highChangePct'],-12.5)

    def test_exact_threshold_and_exclusion_of_selection(self):
        self.assertEqual(self.run_for(5)['status'],'거래량 감소·횡보')
        self.data[self.days[2]]['high']=111
        self.assertEqual(self.run_for(5)['status'],'횡보 범위 초과')

    def test_missing_and_increase(self):
        self.data[self.days[1]]['volume']=150
        self.assertEqual(self.run_for(1)['volumeChangePct'],50)
        del self.data[self.days[2]]
        self.assertNotIn('volumeChangePct',self.run_for(5))
        self.data[self.days[0]]['volume']=0
        self.assertNotIn('volumeChangePct',self.run_for(1))

    def test_dec17_new_cohort(self):
        from pathlib import Path
        from leader_targets import tracked, regular_ok
        from collect_leader_minutes import read
        root=Path(".")
        codes=tracked(root,self.days[0]).keys()-tracked(root,"2026-12-16").keys()
        self.assertEqual(len(codes),7)
        for code in codes:
            daily={}
            for d in self.days[:2]:
                ref=read(root/"regular-daily"/(d+".json"))[code]
                obj=read(root/"intraday"/code/(d+".json"))
                self.assertTrue(regular_ok(obj,code,d,ref))
                daily[d]=ref
            f=analyze_selection(self.days[0],self.days[1],self.days,daily)
            self.assertEqual(f["status"],"횡보 판단 대기")
            if code=="0147B0":
                self.assertEqual((f["volumeChangePct"],f["closeChangePct"]),(-76.37,0.28))
