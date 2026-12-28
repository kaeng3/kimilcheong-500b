import json
import tempfile
import unittest
from contextlib import chdir
from pathlib import Path
from unittest.mock import patch
import workflow_close as w

SCRIPT = Path(w.__file__).with_name('select_integrated.mjs')
DAY = '2026-12-28'
FILE = Path('integrated/leader-selection.json')
ARCHIVE = Path('integrated/leader-history/2026-12-28.json')


def write(path, value):
    Path(path).write_text(json.dumps(value), encoding='utf8')


class Selection(unittest.TestCase):
    def setUp(self):
        tmp = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(chdir(tmp))
        Path('integrated').mkdir()
        Path(SCRIPT.name).write_bytes(SCRIPT.read_bytes())
        for f in ['engine.js', 'package.json']:
            Path(f).write_bytes(SCRIPT.with_name(f).read_bytes())
        write('themes.json', {'themes': []})
        write('latest.json', {'date': DAY})
        write('integrated/coverage.json', dict(date=DAY, valid=99, universe=100))
        for i, name in enumerate(['latest','150b']):
            row = dict(date=DAY, code='00000'+str(i), name=name, previous_close=100,
                       open=100, high=120, low=100, close=115, bars=[[DAY,100,120,100,115]],
                       value=[50000000000,15000000000][i], status='rejected')
            write('integrated/'+name+'.json',dict(date=DAY, as_of=DAY+'T20:05:00+09:00',
                  complete=False, provisional=False, universe=100, stale=1, rows=[row]))
        write(w.REPORT, dict(date=DAY, probe=False, complete=True, expected=2,
                             reconciled=2, partial=0, failed=0))
        self.save = self.enterContext(patch.object(w,'save'))

    def retry(self):
        w.execute('retry',w.dt.datetime.fromisoformat(DAY+'T21:05:00+09:00'))

    def test_repair_before_skip(self):
        write(FILE,dict(date='2026-12-24'))
        self.retry()
        self.retry()
        self.save.assert_called_once_with('daily')
        self.assertEqual(len(w.read(FILE)['leaders']),2)
        self.assertFalse(w.read(FILE)['complete'])
        self.assertEqual(w.read(ARCHIVE)['leaders'], w.read(FILE)['leaders'])

    def test_manual_wins(self):
        write(FILE,dict(date=DAY, leaders=[]))
        self.retry()
        self.save.assert_not_called()
        self.assertFalse(ARCHIVE.exists())

    def test_mixed_snapshot_fails_closed(self):
        path='integrated/150b.json'
        write(path,dict(w.read(path),as_of='mismatch'))
        with self.assertRaises(w.subprocess.CalledProcessError):
            self.retry()
        self.assertFalse(FILE.exists())
        self.save.assert_not_called()
