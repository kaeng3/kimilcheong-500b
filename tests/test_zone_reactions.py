import unittest
from build_leader_research import verified_sessions, zone_snapshot
from zone_reactions import reaction, summarize, replay
from pathlib import Path


ZONE=dict(price=100,low=99,high=101,dates=["2026-12-16"],value=9000,estimated=False)


def bar(time, opening, low, high, close):
    return dict(time=time,open=opening,low=low,high=high,close=close,volume=1)


class ZoneTests(unittest.TestCase):
    def test_gap_across_without_trade(self):
        r=reaction(ZONE,[bar("090000",95,94,98,98),bar("090500",105,103,106,104)])
        self.assertEqual((r["outcome"],r["touches"]),("untouched",0))
        self.assertIsNone(r["breakout"])

    def test_repeat_contacts_and_inclusive_edges(self):
        r=reaction(ZONE,[bar("090000",106,101,107,104),bar("090500",104,99,105,103),
                         bar("091000",103,102,105,104),bar("091500",104,97,105,98)])
        self.assertEqual((r["first"],r["touches"],r["outcome"]),("090000",2,"lost"))
        self.assertEqual(summarize([r])["support"]["decided"],1)

    def test_no_direction_or_close_inside_stays_pending(self):
        rows=[reaction(ZONE,[bar("090000",100,97,104,102)]),
              reaction(ZONE,[bar("090000",95,94,104,101)])]
        self.assertEqual(summarize(rows)["pending"],2)
        self.assertIsNone(summarize(rows)["resistance"]["pct"])

    def test_break_retest_and_failed_break(self):
        bars=[bar("090000",96,94,104,103),bar("090500",104,103,106,105),
              bar("091000",104,100,106,103)]
        r=reaction(ZONE,bars)
        self.assertEqual((r["breakout"],r["retest"],r["retestOutcome"],r["outcome"]),
                         ("090000","091000","held","broken"))
        failed=reaction(ZONE,bars+[bar("091500",103,95,104,97)])
        self.assertEqual((failed["retestOutcome"],failed["outcome"]),("lost","rejected"))
        self.assertEqual(summarize([r,failed])["resistance"]["pct"],50)

    def test_no_lookahead_no_incomplete_market_day(self):
        seen=[]
        def make(prior,levels):
            seen.append([d for d,_ in prior])
            return {"zones":[ZONE]}
        obj={"bars":[bar("090000",105,99,106,104)]}
        days=[("2026-12-16",obj),("2026-12-17",None),("2026-12-18",obj)]
        self.assertFalse(replay(days,None,"2026-12-18",make)["days"])
        self.assertFalse(replay(days,"2026-12-16","2026-12-16",make)["days"])
        out=replay(days,"2026-12-16","2026-12-18",make)
        self.assertEqual(seen,[["2026-12-16"]])
        self.assertEqual(out["summary"]["support"]["success"],1)
        self.assertEqual(out["days"][0]["date"],"2026-12-18")

    def test_real_regular_replay(self):
        sessions=verified_sessions("0147B0","2026-12-18",Path("."))
        result=replay(sessions,"2026-12-17","2026-12-18",zone_snapshot)
        self.assertEqual(len(result["days"]),1)
        rows=result["days"][0]["rows"]
        prior=zone_snapshot(sessions[:-1],{})["zones"]
        self.assertEqual([r["price"] for r in rows],[z["price"] for z in prior])
        self.assertTrue(all(max(r["dates"])<"2026-12-18" for r in rows))
        self.assertEqual(result["summary"]["touched"],4)
