import unittest
from unittest.mock import patch
import sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from scan import evaluate, normalize_days, collect, integer, market_rows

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

    @patch('scan.market_pages')
    def test_market_recovers_codes_skipped_between_pages(self, pages):
        def listing(code):
            return {code: dict(itemCode=code, stockName='종목 ' + code, stockEndType='stock')}

        pages.side_effect = [
            (listing('000001'), 2, []),
            (listing('000002'), 2, []),
            (listing('000003'), 1, []),
        ]
        rows, errors = market_rows()
        self.assertEqual([row['itemCode'] for row in rows], ['000001', '000002', '000003'])
        self.assertEqual(errors, [])
        self.assertEqual([call.args for call in pages.call_args_list],
                         [('KOSPI', 100), ('KOSPI', 97), ('KOSDAQ', 100)])

if __name__ == '__main__':
    unittest.main()
