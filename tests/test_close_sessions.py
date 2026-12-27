import copy
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import close_sessions as sessions
import collect_integrated_minutes as job
from minute_quality import usable
from venue_minutes import fallback

DAY = "2026-12-24"
CODE = "9999T0"
DAILY = dict(code=CODE, date=DAY, open=100, high=100, low=100, close=100,
             volume=149, value=14870, followUp=True)
ROWS = {sessions.clock(540+i*30): (100,100,100,100,10,270+(i+1)*1000)
        for i in range(14)}
PROOF = dict(code=CODE, date=DAY, reason="short_over", previous=90,
             regularEnd=143, singlePriceVolume=0, turnover1530=14270,
             pre=[("083001",3,3,90)],
             post=[("154000",145,2,100),("154000",149,4,100)])


def check(proof=PROOF, rows=ROWS, daily=DAILY):
    return sessions.reconcile(CODE, DAY, daily, rows, proof)


class SessionTests(unittest.TestCase):
    def test_real_counters_and_same_second_trades(self):
        result=check()
        self.assertEqual(result["preMinutes"], [["083000",90,3]])
        self.assertEqual(result["postMinutes"], [["154000",100,6]])
        self.assertEqual(result["regularValue"],14000)
        self.assertEqual(result["regularBars"][0]["value"],1000)
        self.assertEqual(result["status"],"sessions_balanced")
        self.assertFalse(result["priceLevelsEligible"])
        self.assertFalse(usable(result,CODE,DAY,DAILY))

    def test_first_minute_must_not_include_preopen_even_if_plausible(self):
        rows=copy.deepcopy(ROWS)
        rows["090000"]=(100,130,100,100,10,1270)
        result=check(dict(PROOF,reason="investment_warning"),rows,dict(DAILY,high=130))
        self.assertEqual(result["regularBars"][0]["value"],1000)

    def test_identity_and_restrictions(self):
        for change in (dict(date="2026-12-23"),dict(code="000001"),dict(reason="normal"),
                       dict(singlePriceVolume=1),dict(regularEnd=142),dict(turnover1530=14269)):
            with self.subTest(change=change), self.assertRaises(ValueError):
                check(dict(PROOF,**change))

    def test_reject_missing_duplicate_wrong_time_and_price(self):
        for post in ([], [PROOF["post"][1]], PROOF["post"]*2, [("160000",149,6,100)],
                     [("154000",149,6,110)], [("154061",149,6,100)], [("154000",149,5,100)]):
            with self.subTest(post=post), self.assertRaises(ValueError):
                check(dict(PROOF,post=post))

    def test_gap_in_regular_session(self):
        rows=copy.deepcopy(ROWS)
        del rows["103000"]
        with self.assertRaises(ValueError):
            check(rows=rows)

    def test_no_tolerance_for_auction_difference(self):
        for change in (dict(value=14869),dict(volume=150),dict(open=99),dict(low=99)):
            with self.subTest(change=change), self.assertRaises(ValueError):
                check(daily=dict(DAILY,**change))

    def test_fail_closed_on_date_mismatch(self):
        with patch.object(sessions,"get",return_value={"output2":[{"stck_bsop_date":"20261223"},{}]}):
            with self.assertRaisesRegex(ValueError,"not_latest_day"):
                sessions.evidence({},CODE,DAY,DAILY)

    def test_verified_j_session_does_not_override_un_gate(self):
        audit={}
        with patch('venue_minutes.query',side_effect=[(ROWS,[],[]),({},[],[])]), \
             patch.object(sessions,'evidence',return_value=PROOF):
            obj=fallback({},DAY,CODE,DAILY,session_audit=audit)
        self.assertEqual(audit["volumeGap"],0)
        self.assertEqual(obj["status"],"partial")
        self.assertFalse(usable(obj,CODE,DAY,DAILY))

    def test_existing_partial_retained_and_audit_visible(self):
        with tempfile.TemporaryDirectory() as temp, \
             patch.dict(os.environ,KIS_APP_KEY='mock',KIS_APP_SECRET='mock'), \
             patch.object(job,'integrated_targets',return_value=[DAILY]), \
             patch.object(job,'request',return_value={'access_token':'mock'}), \
             patch.object(job,'collect',return_value=[]), \
             patch('venue_minutes.query',side_effect=[(ROWS,[],[]),({},[],[])]), \
             patch.object(sessions,'evidence',return_value=PROOF):
            old=Path.cwd()
            try:
                os.chdir(temp)
                root=Path("integrated")
                for name in ("latest.json","150b.json"):
                    job.write(root/name,dict(date=DAY,rows=[]))
                p=root/"intraday"/CODE/(DAY+".json")
                job.write(p,dict(date=DAY,code=CODE,status="partial",coverage={"minutes":14}))
                original=p.read_bytes()
                job.main()
                r=job.read(root/"minute-report.json")
                self.assertEqual(r["partialWithBalancedSessions"],1)
                self.assertEqual(r["reconciled"],0)
                self.assertFalse(r["complete"])
                self.assertTrue(r["results"][0]["retained"])
                self.assertEqual(r["results"][0]["sessionAudit"]["valueGap"],0)
                self.assertEqual(p.read_bytes(),original)
            finally:
                os.chdir(old)


class MeasuredSessionTests(unittest.TestCase):
    def test_measured_dec24_ticks_and_five_regular_archives(self):
        doc=job.read(Path("session-audits")/(DAY+".json"))
        self.assertEqual({x["code"] for x in doc["results"]},
                         {"263860","136540","0147B0","032190","0015S0"})
        total=0
        for x in doc["results"]:
            code=x["code"]
            with self.subTest(code=code):
                proof=x["proof"]
                d=x["daily"]
                pre,p=sessions.close_minutes(proof["pre"],"083000","084000",proof["previous"],0)
                post,end=sessions.close_minutes(proof["post"],"154000","160000",d["close"],proof["regularEnd"])
                self.assertEqual(pre,x["audit"]["preMinutes"])
                self.assertEqual(post,x["audit"]["postMinutes"])
                self.assertEqual(end,d["volume"])
                q=end-proof["regularEnd"]
                self.assertEqual(proof["turnover1530"]+q*d["close"],d["value"])
                self.assertFalse(x["audit"]["priceLevelsEligible"])
                self.assertFalse(x["audit"]["alertEnabled"])
                archived=job.read(Path("integrated/intraday")/code/(DAY+".json"))
                bars=copy.deepcopy(archived["bars"])
                self.assertEqual(sum(b["volume"] for b in bars)+p+q,end)
                bars[0]["value"]-=x["firstBucketPreOpenValueRemoved"]
                self.assertEqual(sum(b["value"] for b in bars)+p*proof["previous"]+q*d["close"],d["value"])
                self.assertEqual(sum(b["value"] for b in bars),x["audit"]["regularValue"])
                total+=p+q
        self.assertEqual(total,12607)

    def test_reject_revision_before_using_historical_ticks(self):
        doc=job.read(Path("session-audits")/(DAY+".json"))
        x=doc["results"][0]
        with self.assertRaisesRegex(ValueError,"changed_daily"):
            sessions.recover({},x["code"],DAY,dict(x["daily"],volume=1),{})
