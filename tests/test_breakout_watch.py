import unittest
from copy import deepcopy
from breakout_watch import screen


class WatchTests(unittest.TestCase):
    def setUp(self):
        self.days=[f"2026-12-{n}" for n in (16,17,18,21,22,23)]
        self.daily={d:dict(volume=60,low=100,high=110,close=104) for d in self.days}
        self.daily[self.days[0]].update(volume=100,close=102)
        self.daily[self.days[-1]]["close"]=106
        self.sessions=[]
        self.report=dict(asOf=self.days[-1],days=[])
        for i,d in enumerate(self.days):
            bars=[dict(time=t,low=105 if i==5 else 101,volume=20)
                  for t in ["090000","090500","091000","091500"]]
            self.sessions.append((d,dict(bars=bars)))
            if i:
                row=dict(low=107,high=109,price=108,first="090000" if i in (3,5) else None,
                    role="resistance" if i in (3,5) else None,breakout=None,
                    outcome="rejected" if i in (3,5) else "untouched")
                self.report['days'].append(dict(date=d,basis=self.days[i-1],rows=[row]))

    def check(self):
        return screen(self.days[0],self.days[-1],self.days,self.daily,self.sessions,self.report)

    def test_all_conditions_and_no_alert(self):
        w=self.check()
        self.assertTrue(w["ready"])
        self.assertFalse(w["alertEnabled"])
        self.assertEqual(w["medianVolumePct"],60)
        self.assertEqual(w["rangePct"],10)
        self.assertEqual(len(w["contacts"]),2)

    def test_every_gate_required(self):
        for fields in (dict(volume=61),dict(low=99),dict(close=102)):
            self.setUp()
            for d in self.days[1:]:
                self.daily[d].update(fields)
            self.assertFalse(self.check()["ready"])

    def test_no_duplicate_or_unrelated_zone(self):
        first=self.report["days"][2]["rows"][0]
        first.update(low=112,high=114,price=113)
        rows=self.report["days"][-1]["rows"]
        rows.append(deepcopy(rows[0]))
        self.assertEqual(len(self.check()["contacts"]),1)
        self.assertFalse(self.check()["ready"])

    def test_incomplete_window_or_stale_report(self):
        self.sessions[1]=(self.days[1],None)
        self.assertFalse(self.check()["ready"])
        self.setUp()
        self.report["asOf"]=self.days[-2]
        self.assertFalse(self.check()["ready"])

    def test_reselection_requires_new_window(self):
        w=screen(self.days[1],self.days[-1],self.days,self.daily,self.sessions,self.report)
        self.assertFalse(w["ready"])
        self.assertEqual(w["observed"],4)

    def test_missing_bucket_or_no_improvement(self):
        bars=self.sessions[-1][1]["bars"]
        bars[-1]["low"]=100
        self.assertFalse(self.check()["ready"])
        bars.pop()
        self.assertIsNone(self.check()["checks"]["absorption"])

    def test_break_resets_resistance_and_overhead_required(self):
        self.report["days"][3]["rows"][0]["breakout"]="103000"
        self.assertFalse(self.check()["ready"])
        self.setUp()
        self.daily[self.days[-1]]["close"]=110
        self.assertFalse(self.check()["ready"])

    def test_build_publishes_only_qualified_names(self):
        import json
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from unittest.mock import patch
        import build_leader_research as builder
        start,end=self.days[0],self.days[-1]
        stock=dict(code="111111",name="Test",theme="Test",state="신규",close=102)
        selection=dict(date=start,leaders=[stock],themes=[])
        raw={d:dict(row,open=102) for d,row in self.daily.items()}
        history=dict(raw=raw,bars=[[d,r["open"],r["high"],r["low"],r["close"],r["volume"]] for d,r in raw.items()])
        with TemporaryDirectory() as tmp:
            root=Path(tmp)/"integrated"
            (root/"box-history").mkdir(parents=True)
            (root/"latest.json").write_text(json.dumps(dict(date=end)))
            (root/"box-history"/"111111.json").write_text(json.dumps(history))
            with patch.object(builder,"verified_sessions",return_value=self.sessions),patch.object(builder,"replay",return_value=self.report):
                for expected in (["111111"],[]):
                    builder.build(root,root,selection)
                    data=json.loads((root/"leader-research.json").read_text())
                    self.assertEqual(data["breakoutCandidates"],expected)
                    self.assertEqual(data["tracking"][0]["state"]=="돌파 준비",bool(expected))
                    self.sessions[2]=(self.days[2],None)
