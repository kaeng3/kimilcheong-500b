import datetime as dt
import unittest
from collect_leader_minutes import target_date, quality, aggregate

class LeaderMinuteTests(unittest.TestCase):
    def test_retained_leaders_follow_current_session(self):
        now=dt.datetime(2026,12,17,20,1)
        self.assertEqual(target_date({"date":"2026-12-17"},{"date":"2026-12-16"},now,True),now.date())
    def test_skip_stale_or_before_close(self):
        self.assertIsNone(target_date({"date":"2026-12-16"},{"date":"2026-12-16"},dt.datetime(2026,12,17,20),True))
        self.assertIsNone(target_date({"date":"2026-12-17"},{"date":"2026-12-16"},dt.datetime(2026,12,17,15),True))
    def test_skip_weekend(self):
        self.assertIsNone(target_date({"date":"2026-12-19"},{"date":"2026-12-16"},dt.datetime(2026,12,19,20),True))
    def test_quality_preserves_coverage(self):
        self.assertGreater(quality({"coverage":{"minutes":380},"bars":[{"estimatedMinutes":2}]}),quality({"coverage":{"minutes":370},"bars":[]}))
    def test_aggregate(self):
        rows=[{"time":"090000","open":100,"high":100,"low":100,"close":100,"volume":10,"cumulativeValue":1000},{"time":"090100","open":110,"high":110,"low":110,"close":110,"volume":10,"cumulativeValue":2100}]
        bars=aggregate(rows)
        self.assertEqual((len(bars),bars[0]["value"],bars[0]["volume"],bars[0]["estimatedMinutes"]),(1,2100,20,0))
