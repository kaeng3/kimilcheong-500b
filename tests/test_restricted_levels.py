"""Measured replay, rejection cases, and persistence of fresh evidence."""
import copy
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import collect_integrated_minutes as job
from build_leader_research import verified_sessions, zone_snapshot
from minute_quality import usable
from restricted_levels import restricted

DAY = "2026-12-24"
ROOT = Path(__file__).resolve().parents[1] / "integrated"
DOC = job.read(ROOT.parent / "session-audits" / (DAY + ".json"))


def observations(code):
    obj = job.read(ROOT / "intraday" / code / (DAY + ".json"))
    daily = job.read(ROOT / "box-history" / (code + ".json"))["raw"][DAY]
    return obj, daily


class RestrictedLevels(unittest.TestCase):
    def test_measured_five_are_levels_only(self):
        for item in DOC["results"]:
            code = item["code"]
            obj, daily = observations(code)
            original = copy.deepcopy(obj)
            levels = []
            un = verified_sessions(code, DAY, ROOT, for_levels=levels)
            self.assertIsNone(dict(un)[DAY])
            data = dict(levels)[DAY]
            self.assertEqual(data, restricted(obj, code, DAY, daily, ROOT))
            self.assertFalse(usable(data, code, DAY, daily))
            self.assertFalse(data["alertEnabled"])
            self.assertEqual(data["status"], "restricted_exact")
            self.assertTrue(zone_snapshot([(DAY, data)], {})["zones"])
            self.assertEqual(obj, original)
            self.assertEqual(len(data["bars"]), 14 if data["reason"] == "short_over" else 77)
            self.assertFalse(any(b["estimatedMinutes"] for b in data["bars"]))
            for key in ("volume", "value"):
                audit = item["audit"]
                total = sum(b[key] for b in data["bars"])
                self.assertEqual(total + audit["pre"+key.title()] + audit["post"+key.title()], daily[key])
            if code == "263860":
                self.assertEqual(data["bars"][0]["value"], 4210041600 - 13949600)

    def test_one_share_or_won_fails_even_when_ratios_are_recomputed(self):
        for item in DOC["results"]:
            code = item["code"]
            for key in ("volume", "value"):
                for delta in (-1, 1):
                    obj, daily = observations(code)
                    obj["bars"][1][key] += delta
                    obj["coverage"][key+"Ratio"] = sum(b[key] for b in obj["bars"])/daily[key]
                    obj["priceLevelsEligible"] = True
                    self.assertIsNone(restricted(obj, code, DAY, daily, ROOT), (code, key, delta))
                    obj, daily = observations(code)
                    daily[key] += delta
                    self.assertIsNone(restricted(obj, code, DAY, daily, ROOT))

    def test_unproven_or_inconsistent_sessions_never_qualify(self):
        code = "136540"
        for fault in ("duplicate", "reason", "time", "qty", "venue", "single", "source",
                      "date", "probe", "gap", "auction", "adjustment", "missing", "boundary",
                      "price", "estimate", "nx", "empty", "close", "wrong_code", "totals"):
            with self.subTest(fault=fault):
                obj, daily = observations(code)
                doc = copy.deepcopy(DOC)
                row = next(x for x in doc["results"] if x["code"] == code)
                proof = row["proof"]
                if fault == "duplicate": doc["results"].append(row)
                if fault == "reason": proof["reason"] = row["audit"]["reason"] = "normal"
                if fault == "time": proof["post"][0][0] = "153959"
                if fault == "qty": proof["post"][0][2] += 1
                if fault == "venue": obj["venueMinutes"]["NX"] = 1
                if fault == "single": proof["singlePriceVolume"] = 1
                if fault == "source": obj["source"] = "KIS UN"
                if fault == "date": proof["date"] = "2026-12-23"
                if fault == "probe": obj["probe"] = True
                if fault == "gap": row["audit"]["valueGap"] = 1
                if fault == "auction": obj["bars"][1]["time"] = "093500"
                if fault == "adjustment": row["firstBucketPreOpenValueRemoved"] += 1
                if fault == "missing": del proof["post"]
                if fault == "boundary": proof["turnover1530"] += 1
                if fault == "price": proof["pre"][0][-1] += 1
                if fault == "estimate": obj["bars"][1]["estimatedMinutes"] = 1
                if fault == "nx": doc["checks"]["nxDailyRows"] = 1
                if fault == "empty": doc = {}
                if fault == "close": obj["close"] += 1
                if fault == "wrong_code": proof["code"] = "123456"
                if fault == "totals": row["audit"]["regularVolume"] += 1
                self.assertIsNone(restricted(obj, code, DAY, daily, ROOT, doc))

    def test_new_evidence_round_trip_and_retention(self):
        code = "9999T0"
        daily = dict(code=code, date=DAY, open=100, high=100, low=100, close=100,
                     volume=149, value=14870, followUp=True)
        rows = {f"{t//60:02}{t%60:02}00": (100,100,100,100,10,270+(i+1)*1000)
                for i,t in enumerate(range(540,931,30))}
        proof = dict(code=code, date=DAY, prior="20261223", reason="short_over", previous=90,
                     regularEnd=143, singlePriceVolume=0, turnover1530=14270,
                     pre=[("083001",3,3,90)], post=[("154000",149,6,100)])
        with tempfile.TemporaryDirectory() as temp, \
             patch.dict(os.environ,KIS_APP_KEY="mock",KIS_APP_SECRET="mock"), \
             patch.object(job,"integrated_targets",return_value=[daily]), \
             patch.object(job,"request",return_value={"access_token":"mock"}), \
             patch.object(job,"collect",return_value=[]), \
             patch("venue_minutes.query",side_effect=[(rows,[],[]),({},[],[])]*2), \
             patch("close_sessions.evidence",return_value=proof):
            old = Path.cwd()
            try:
                os.chdir(temp)
                root = Path("integrated")
                for name in ("latest.json","150b.json"):
                    job.write(root/name, dict(date=DAY, rows=[]))
                for retained in (False,True):
                    job.main()
                    report = job.read(root/"minute-report.json")
                    self.assertEqual((report["levelsEligible"],report["restrictedExact"]), (1,1))
                    self.assertFalse(report["complete"])
                    row = report["results"][0]
                    self.assertEqual(row.get("retained",False), retained)
                    self.assertTrue(row["priceLevelsEligible"])
                    self.assertEqual(row["status"],"partial")
                    obj = job.read(root/"intraday"/code/(DAY+".json"))
                    self.assertTrue(restricted(obj,code,DAY,daily))
                    self.assertFalse(usable(obj,code,DAY,daily))
            finally:
                os.chdir(old)
