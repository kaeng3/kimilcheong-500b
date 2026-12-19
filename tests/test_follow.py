import unittest
from tempfile import TemporaryDirectory
from pathlib import Path
from leader_targets import tracked, integrated_targets
from collect_leader_minutes import write


class FollowTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.day = "2026-12-18"
        self.un = self.root / "integrated"
        for root, day, codes in [
            (self.root, "2026-12-16", ["008970","053800"]),
            (self.root, "2026-12-17", ["053800"]),
            (self.root, "2026-12-21", ["111111"]),
            (self.un, "2026-12-17", ["0091L0","053800"])
        ]:
            write(root / "leader-history" / (day+".json"),
                  dict(date=day,leaders=[dict(code=c) for c in codes]))
        write(self.root / "leaders.json", dict(date=self.day,leaders=[dict(code="115440")]))

    def test_reselection_and_future(self):
        rows = tracked(self.root,self.day)
        self.assertEqual(set(rows), {"008970","053800","115440"})
        self.assertEqual(rows["053800"]["selectedDate"], "2026-12-17")

    def test_previous_only(self):
        self.assertEqual(set(tracked(self.root,"2026-12-16")),{"008970","053800"})

    def test_market_isolation_and_missing_daily(self):
        detected = [dict(code="0091L0",close=10)]
        rows = integrated_targets(self.un,self.day,detected*2)
        self.assertEqual([x["code"] for x in rows],["0091L0","053800"])
        self.assertNotIn("close",rows[1])
        write(self.un/"box-history"/"053800.json",dict(raw={self.day:dict(close=99)}))
        self.assertEqual(integrated_targets(self.un,self.day,detected)[1]["close"],99)

    def test_dec16_cohort_follow_up(self):
        from leader_targets import regular_ok
        from collect_leader_minutes import read
        codes=tracked(Path("."),"2026-12-16")
        self.assertEqual(len(codes),7)
        for date in ("2026-12-17","2026-12-18"):
            refs=read(Path("regular-daily")/(date+".json"))
            for code in codes:
                obj=read(Path("intraday")/code/(date+".json"))
                ref=refs[code]
                self.assertTrue(regular_ok(obj,code,date,ref))
                self.assertFalse(regular_ok(obj,code,date,dict(ref,volume=ref["volume"]+1)))
                self.assertFalse(regular_ok(obj,code,date,dict(ref,value=ref["value"]*2)))
                self.assertFalse(regular_ok(obj,code,date,dict(ref,close=ref["close"]+1)))
                obj["bars"].pop(1)
                self.assertFalse(regular_ok(obj,code,date,ref))

    def test_collection_uses_history_and_preserves_verified_file(self):
        import os
        from unittest.mock import patch
        import collect_leader_minutes as collector
        from collect_leader_minutes import read
        date=self.day
        refs=read(Path("regular-daily")/(date+".json"))
        write(self.root/"latest.json",dict(date=date,rows=[]))
        write(self.root/"regular-daily"/(date+".json"),{c:refs[c] for c in ("008970","053800")})
        saved=self.root/"intraday"/"008970"/(date+".json")
        write(saved,read(Path("intraday")/"008970"/(date+".json")))
        original=saved.read_bytes()
        with patch.object(collector,"ROOT",self.root), patch.dict(os.environ,{"KIS_APP_KEY":"test","KIS_APP_SECRET":"test","KIS_AUTO":"0","GITHUB_STEP_SUMMARY":""}), patch.object(collector,"request",return_value={"access_token":"mock"}), patch("scan.inspect_stock",return_value={"warning":"missing"}), patch.object(collector,"collect",return_value=[]) as collect:
            collector.main()
        self.assertEqual(saved.read_bytes(),original)
        self.assertEqual([call.args[1] for call in collect.call_args_list],["053800","115440"])
        report=read(self.root/"price-clusters.json")
        self.assertEqual((report["expected"],report["reconciled"],report["complete"]),(3,1,False))

    def test_prior_leaders_get_levels_without_becoming_new_picks(self):
        from build_leader_research import cumulative
        from leader_targets import verified_today
        current=verified_today(Path("."),self.day)
        prior=tracked(Path("."),"2026-12-16")
        self.assertTrue(set(prior)<=set(current))
        for code in prior:
            self.assertEqual(cumulative(code,self.day,{})["sessions"],3)
