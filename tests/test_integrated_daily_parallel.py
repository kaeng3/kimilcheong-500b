"""Offline tests of shared pacing, parallel deterministic output and coverage."""
import datetime as dt
import json
import os
import sys
import tempfile
import threading
import time
import unittest
from contextlib import chdir
from pathlib import Path
from unittest.mock import patch
import collect_integrated_daily as d

DAY = dt.date(2026, 12, 28)
PREV = DAY - dt.timedelta(days=4)


class DailyTests(unittest.TestCase):
    def test_global_rate_limit_across_threads(self):
        limiter = d.RateLimiter(.025)
        times = []
        def call(_):
            limiter.wait()
            times.append(time.monotonic())
        with d.ThreadPoolExecutor(max_workers=4) as pool:
            list(pool.map(call, range(12)))
        ordered = sorted(times)
        self.assertEqual(len(ordered), 12)
        self.assertTrue(all(b-a >= .020 for a,b in zip(ordered,ordered[1:])))
        self.assertGreaterEqual(ordered[-1]-ordered[0], .24)

    def test_attempts_are_all_paced(self):
        limiter = unittest.mock.Mock()
        valid = {"rt_cd":"0", "output2":[{
            "stck_bsop_date":"20261228", "stck_oprc":"100", "stck_hgpr":"120",
            "stck_lwpr":"99", "stck_clpr":"115", "acml_vol":"10",
            "acml_tr_pbmn":"1000"}]}
        with patch.object(d, "request", side_effect=[RuntimeError("retry"), valid]), patch.object(d.time, "sleep"):
            result = d.fetch_days({}, "000001", PREV, DAY, limiter)
        self.assertEqual(limiter.wait.call_count, 2)
        self.assertEqual(result[DAY.isoformat()]["close"], 115)

    def fixture(self, workers, missing=0):
        codes = [f"{i:06d}" for i in range(1,51)]
        listings = [{"itemCode":c, "stockName":"테스트"+c, "market":"KOSDAQ"} for c in reversed(codes)]
        lock = threading.Lock()
        active=maximum=0
        def fetch(headers, code, start, end, limiter):
            nonlocal active, maximum
            if end < DAY:
                return {}
            with lock:
                active += 1
                maximum=max(maximum,active)
            try:
                time.sleep(.004)
                if int(code)<=missing:
                    raise ValueError("missing")
                x={"open":10000,"high":12000,"low":9900,"close":11500,
                   "volume":50000,"value":60_000_000_000 if int(code)%2 else 20_000_000_000}
                prior={**x,"open":10000,"low":10000,"high":10000,"close":10000}
                return {PREV.isoformat():prior, DAY.isoformat():x}
            finally:
                with lock:
                    active-=1
        with tempfile.TemporaryDirectory() as tmp, chdir(tmp), patch.object(d,"WORKERS",workers), \
             patch.object(d,"market_rows",return_value=(listings,[])), patch.object(d,"request",return_value={"access_token":"synthetic"}), \
             patch.object(d,"fetch_days",side_effect=fetch), patch.object(sys,"argv",["collect_integrated_daily.py","--date",DAY.isoformat()]), \
             patch.dict(os.environ,{"KIS_APP_KEY":"synthetic","KIS_APP_SECRET":"synthetic"}):
            if missing>1:
                folder=Path("integrated");folder.mkdir()
                before='{"date":"2026-12-24","sentinel":true}'
                (folder/"latest.json").write_text(before)
                with self.assertRaisesRegex(RuntimeError,"Coverage below 98%"):
                    d.main()
                self.assertEqual((folder/"latest.json").read_text(),before)
                self.assertFalse((folder/"coverage.json").exists())
                return
            d.main()
            output={}
            for p in Path("integrated").rglob("*.json"):
                j=json.loads(p.read_text())
                for key in ["as_of","attempted_at","checked_at"]:
                    j.pop(key,None)
                output[str(p)]=j
            return output,maximum

    def test_parallel_matches_serial(self):
        a,single=self.fixture(1)
        b,parallel=self.fixture(4)
        self.assertEqual(a,b)
        self.assertEqual(single,1)
        self.assertGreater(parallel,1)
        cov=b["integrated/coverage.json"]
        self.assertEqual((cov["valid"],cov["universe"]), (50,50))
        self.assertEqual(len(b["integrated/latest.json"]["rows"]),25)
        self.assertEqual(len(b["integrated/150b.json"]["rows"]),25)

    def test_98_percent_gate_and_missing_never_fabricated(self):
        data,_=self.fixture(4,missing=1)
        cov=data["integrated/coverage.json"]
        self.assertEqual((cov["valid"],cov["universe"]), (49,50))
        self.assertEqual(cov["missing"][0]["code"],"000001")
        self.assertFalse(data["integrated/latest.json"]["complete"])
        self.assertEqual(data["integrated/latest.json"]["stale"],1)
        self.assertNotIn("integrated/box-history/000001.json",data)
        self.fixture(4,missing=2)

if __name__ == "__main__":
    unittest.main()
