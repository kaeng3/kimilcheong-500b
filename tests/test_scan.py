import unittest
from unittest.mock import patch
import sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from scan import evaluate, normalize_days, collect, integer

class ScannerTests(unittest.TestCase):
    def setUp(self):
        self.row = dict(open=100, high=115, low=100, close=109, previous_close=100, value=50_000_000_000)
    def test_inclusive_boundaries(self):
        self.assertEqual(evaluate(self.row)['status'], 'match')
    def test_each_condition(self):
        for diff in [dict(value=49_999_999_999), dict(previous_close=101), dict(close=108), dict(low=101, open=101, close=111)]:
            self.assertEqual(evaluate(dict(self.row, **diff))['status'], 'rejected')
    def test_missing_previous_not_zero_filled(self):
        self.assertEqual(evaluate(dict(self.row, previous_close=None))['status'], 'unresolved')
    def test_invalid_ohlc(self):
        self.assertEqual(evaluate(dict(self.row, high=99))['status'], 'unresolved')
    def test_integral_json_decimals_and_precision(self):
        self.assertEqual(integer('14440.0'), 14440)
        self.assertEqual(integer(14440.0), 14440)
        for invalid in ('1.5', -1, '9007199254740992'):
            with self.assertRaises(ValueError):
                integer(invalid)
    def test_unverified_source_not_confirmed(self):
        self.assertEqual(evaluate(dict(self.row, warning='시세 불일치'))['status'], 'unresolved')
    def test_mismatched_symbol_rejected(self):
        with self.assertRaises(ValueError):
            normalize_days(dict(code=200, data=[dict(symbolCode='A000660')]), '005930')
    @patch('scan.market_rows', return_value=([], ['offline']))
    def test_failed_universe_is_not_empty_success(self, mocked):
        with self.assertRaises(RuntimeError):
            collect()

if __name__ == '__main__':
    unittest.main()
