"""No network, tokens, or production pushes. Also runs with unittest discovery."""
import datetime as dt
import json
import os
import tempfile
import unittest
from contextlib import chdir
from pathlib import Path
from unittest.mock import patch

import workflow_close as w

DAY = "2026-12-24"
PREV = "2026-12-23"


def clock(hm="20:01", day=DAY):
    return dt.datetime.fromisoformat(f"{day}T{hm}:00+09:00")


def put(path, **data):
    p = Path(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data))


class CloseTests(unittest.TestCase):
    def setUp(self):
        tmp = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(chdir(tmp))
        self.enterContext(patch.dict(os.environ, {}, clear=True))
        self.calls = []
        self.public("15:31")
        self.daily(PREV)
        self.minutes(PREV)
        self.enterContext(patch.object(w, "save", side_effect=self.saved))
        self.enterContext(patch.object(w, "run", side_effect=self.collect))

    def public(self, hm, ok=True, day=DAY):
        stamp = clock(hm, day).isoformat()
        put("latest.json", date=day, as_of=stamp)
        put("update-status.json", ok=ok, attempted_at=stamp)

    def daily(self, day=DAY, stamp="v1"):
        put("integrated/coverage.json", date=day, valid=99, universe=100)
        put("integrated/latest.json", date=day, as_of=stamp)
        put("integrated/150b.json", date=day)

    def minutes(self, day=DAY, complete=True, **extra):
        put("integrated/minute-report.json", date=day, complete=complete, probe=False,
            expected=4, reconciled=4 if complete else 3, partial=0 if complete else 1,
            failed=0, **extra)

    def saved(self, stage):
        self.calls.append("save-" + stage)

    def collect(self, script, *args):
        self.calls.append((script, args))
        if script == "collect_integrated_daily.py":
            self.daily(stamp="v2")
        else:
            self.minutes()

    def test_regular_windows(self):
        self.assertFalse(w.public_due(clock("15:35")))
        self.assertTrue(w.public_due(clock()))
        self.public("20:03")
        self.assertFalse(w.public_due(clock("20:10")))
        self.assertFalse(w.public_due(clock("02:15", "2026-12-25")))
        self.assertTrue(w.public_due(clock("15:31", "2026-12-25")))

    def test_failed_public_can_recover(self):
        self.public("20:04", ok=False)
        self.assertTrue(w.public_due(clock("20:05")))

    def test_missing_public_timestamp_and_bad_status(self):
        put("latest.json", date=DAY)
        self.assertTrue(w.public_due(clock()))
        Path("update-status.json").unlink()
        self.assertTrue(w.public_due(clock()))

    def test_primary_retry_and_duplicate(self):
        for mode in ("primary", "retry", "primary", "manual"):
            w.execute(mode, clock("21:05"))
        self.assertEqual(self.calls, [
            ("collect_integrated_daily.py", ("--date", DAY)), "save-daily",
            ("collect_integrated_minutes.py", ()), "save-minutes"])

    def test_retry_can_arrive_first_or_after_midnight(self):
        w.execute("retry", clock("02:00", "2026-12-25"))
        w.execute("primary", clock("03:00", "2026-12-25"))
        self.assertEqual(len(self.calls), 4)
        self.assertEqual(self.calls[0][1], ("--date", DAY))

    def test_refresh_recovery_never_collects_stale_trading_date(self):
        self.public("20:05", day=PREV)
        for hm in ("15:31", "20:01", "23:30"):
            w.execute("primary", clock(hm))
        self.assertEqual(self.calls, [])

    def test_no_work_on_holiday(self):
        self.public("20:10", day=PREV)
        w.execute("retry", clock("21:05"))
        self.assertEqual(self.calls, [])

    def test_automatic_before_close_or_future(self):
        w.execute("primary", clock("19:59"))
        w.execute("retry", clock("21:05", PREV))
        self.assertEqual(self.calls, [])

    def test_historical_target_never_rolls_back(self):
        self.daily()
        with self.assertRaises(ValueError):
            w.execute("manual", clock(), target=PREV, force=True)
        self.assertEqual(self.calls, [])

    def test_bad_manual_date(self):
        for day in ("x", "2026-02-30", "20261224", "2026-12-25"):
            with self.subTest(day=day), self.assertRaises(ValueError):
                w.execute("manual", clock(), target=day)
        with self.assertRaises(ValueError):
            w.execute("manual", clock("19:59"), target=DAY)
        self.assertEqual(self.calls, [])

    def test_manual_bootstrap_is_intentional(self):
        self.daily()
        w.execute("manual", clock(), target=DAY, bootstrap=True)
        self.assertEqual(self.calls[0][1], ("--date", DAY, "--bootstrap"))

    def test_force_manual(self):
        self.daily()
        w.execute("manual", clock(), target=DAY, force=True)
        self.assertEqual(len(self.calls), 4)

    def test_unconfirmed_manual_default(self):
        with patch.object(w, "run") as run:
            w.execute("manual", clock())
            run.assert_called_once_with("collect_integrated_daily.py")
        self.assertEqual(self.calls, [])

    def test_newer_daily_blocks_automatic(self):
        self.daily("2026-12-25")
        w.execute("primary", clock())
        self.assertEqual(self.calls, [])

    def test_missing_coverage(self):
        Path("integrated/coverage.json").unlink()
        w.execute("primary", clock())
        self.assertEqual(len(self.calls), 4)

    def test_malformed_snapshot_fails_closed(self):
        put("integrated/coverage.json", date="bad")
        with self.assertRaises(ValueError):
            w.execute("retry", clock())
        self.assertEqual(self.calls, [])

    def test_incomplete_daily_set(self):
        self.daily()
        Path("integrated/150b.json").unlink()
        w.execute("retry", clock())
        self.assertEqual(len(self.calls), 4)

    def test_below_98_recollects(self):
        self.daily()
        put("integrated/coverage.json", date=DAY, valid=97, universe=100)
        w.execute("retry", clock())
        self.assertEqual(len(self.calls), 4)

    def test_98_threshold_is_preserved(self):
        self.daily()
        put("integrated/coverage.json", date=DAY, valid=98, universe=100)
        self.minutes()
        w.execute("retry", clock())
        self.assertFalse(self.calls)

    def test_stale_report_only(self):
        self.daily()
        w.execute("primary", clock())
        self.assertEqual(self.calls, [("collect_integrated_minutes.py", ()), "save-minutes"])

    def test_no_report_retry(self):
        self.daily()
        Path("integrated/minute-report.json").unlink()
        w.execute("retry", clock())
        self.assertEqual(len(self.calls), 2)

    def test_partial_once_and_diagnostics_before_failure(self):
        self.daily()
        self.minutes(complete=False)
        w.execute("primary", clock())
        self.assertFalse(self.calls)
        with patch.object(w, "run", side_effect=lambda *_: self.minutes(complete=False)):
            with self.assertRaises(RuntimeError):
                w.execute("retry", clock("21:05"))
        self.assertEqual(self.calls, ["save-minutes"])
        w.execute("retry", clock("22:30"))
        w.execute("retry", clock("21:05", "2026-12-25"))
        self.assertEqual(self.calls, ["save-minutes"])

    def test_failed_daily_does_not_trigger_minutes(self):
        with patch.object(w, "run", side_effect=RuntimeError), self.assertRaises(RuntimeError):
            w.execute("primary", clock())
        self.assertFalse(self.calls)
        w.execute("retry", clock())
        self.assertEqual(len(self.calls), 4)

    def test_crash_after_daily_save_recovers_without_daily(self):
        def crash(script, *args):
            if "minutes" in script:
                raise RuntimeError
            self.collect(script, *args)
        with patch.object(w, "run", side_effect=crash), self.assertRaises(RuntimeError):
            w.execute("primary", clock())
        self.assertEqual(self.calls[-1], "save-daily")
        w.execute("retry", clock())
        self.assertEqual(len(self.calls), 4)

    def test_revised_daily_requires_new_report(self):
        self.daily()
        self.minutes(dailyAsOf="older")
        w.execute("primary", clock())
        self.assertEqual(len(self.calls), 2)

    def test_manual_minutes(self):
        self.daily()
        self.minutes()
        w.execute("minutes", clock())
        self.assertEqual(len(self.calls), 2)

    def test_bad_collector_output_no_save(self):
        with patch.object(w, "run"), self.assertRaises(RuntimeError):
            w.execute("primary", clock())
        self.assertFalse(self.calls)

    def test_stale_cache_or_missing_box(self):
        self.assertTrue(w.box_due())
        put("box-history/index.json", date=DAY, checked_at=clock().isoformat(),
            listed=2, listed_current=2)
        self.assertFalse(w.box_due())
        self.public("20:10")
        self.assertTrue(w.box_due())

    def test_leader_changes_and_missing_files(self):
        self.assertTrue(w.leaders_due())
        put("leaders.json", date=DAY, leaders=[{"code": "123456"}])
        put("price-clusters.json", date=DAY, complete=True,
            results=[dict(code="123456", selectedDate=DAY)])
        self.assertTrue(w.leaders_due())
        with patch("leader_targets.verified_today", return_value={"123456": 123}):
            self.assertFalse(w.leaders_due())
            put("leaders.json", date=DAY, leaders=[{"code": "123457"}])
            self.assertTrue(w.leaders_due())

    def test_wrong_minute_result_never_saved(self):
        self.daily()
        with patch.object(w, "run"), self.assertRaises(RuntimeError):
            w.execute("retry", clock())
        self.assertFalse(self.calls)

    def test_constraints_on_manual_minutes(self):
        Path("integrated/150b.json").unlink()
        with self.assertRaises(RuntimeError):
            w.execute("minutes", clock())
        self.assertFalse(self.calls)

    def test_inconsistent_timestamp(self):
        put("update-status.json", ok=True, attempted_at="old")
        self.assertTrue(w.public_due(clock("15:33")))
        self.public("10:01")
        self.assertTrue(w.public_due(clock("10:02")))
        self.public("15:33", day=PREV)
        self.assertTrue(w.public_due(clock("15:35")))

    def test_non_object_and_unrecognized_mode(self):
        with self.assertRaises(ValueError):
            w.execute("other", clock())
        Path("latest.json").write_text("[]")
        with self.assertRaises(ValueError):
            w.execute("primary", clock())

    def test_manual_target_already_complete(self):
        self.daily()
        self.minutes()
        w.execute("manual", clock(), target=DAY)
        self.assertFalse(self.calls)


    def test_action_entrypoints(self):
        import runpy
        import sys
        from contextlib import redirect_stdout
        from io import StringIO
        output = Path("output")
        with patch.dict(os.environ, {"GITHUB_OUTPUT": str(output), "FORCE": "true"}):
            for cmd in ("public", "box"):
                with patch.object(sys, "argv", ["workflow_close.py", cmd]):
                    runpy.run_path(w.__file__, run_name="__main__")
        self.assertEqual(output.read_text().splitlines(), ["refresh=true"] * 2)
        with patch.object(sys, "argv", ["workflow_close.py", "leaders"]), redirect_stdout(StringIO()) as out:
            runpy.run_path(w.__file__, run_name="__main__")
        self.assertEqual(out.getvalue().strip(), "true")
        with patch.object(sys, "argv", ["workflow_close.py", "invalid"]), self.assertRaises(ValueError):
            runpy.run_path(w.__file__, run_name="__main__")


class GitBoundaryTests(unittest.TestCase):
    """Only disposable local Git repositories, with transport limited to file."""

    def setUp(self):
        import subprocess
        tmp = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.output = tmp / "output"
        self.enterContext(patch.dict(os.environ, {
            "GIT_ALLOW_PROTOCOL": "file", "GIT_CONFIG_NOSYSTEM": "1",
            "GIT_CONFIG_GLOBAL": os.devnull, "GITHUB_OUTPUT": str(self.output),
            "PATH": os.defpath + os.pathsep + os.environ["PATH"], "HOME": str(tmp)
        }, clear=True))
        self.enterContext(chdir(tmp))

        def git(*args):
            return subprocess.check_output(["git", *args], text=True, stderr=subprocess.PIPE)
        self.git = git
        git("init", "-q", "--bare", "-b", "main", "sink")
        git("init", "-q", "-b", "main", "work")
        self.enterContext(chdir(tmp / "work"))
        git("remote", "add", "origin", str(tmp / "sink"))
        git("-c", "user.name=local", "-c", "user.email=local@localhost",
            "commit", "-qm", "base", "--allow-empty")
        git("push", "-qu", "origin", "main")
        put("latest.json", date=DAY)
        Path("collect_integrated_daily.py").write_text(
            "import json, pathlib\np=pathlib.Path('integrated')\np.mkdir(exist_ok=True)\n"
            "for name in ['coverage','latest','150b']:\n"
            "    (p/(name+'.json')).write_text(json.dumps(dict(date='2026-12-24',"
            "as_of='v1',valid=99,universe=100)))\n")
        Path("collect_integrated_minutes.py").write_text(
            "import json, pathlib\np=pathlib.Path('integrated')\n(p/'intraday').mkdir(exist_ok=True)\n"
            "(p/'minute-report.json').write_text(json.dumps(dict(date='2026-12-24',"
            "complete=True,probe=False,expected=1,reconciled=1,partial=0,failed=0)))\n")

    def test_real_local_saves_and_noop(self):
        w.execute("primary", clock())
        self.assertEqual(self.git("rev-list", "--count", "origin/main").strip(), "3")
        self.assertIn("changed=true", self.output.read_text())
        self.output.unlink()
        w.execute("retry", clock("21:06"))
        w.save("minutes")
        self.assertFalse(self.output.exists())
        self.assertEqual(self.git("rev-list", "--count", "origin/main").strip(), "3")

    def test_daily_dispatch_precedes_minute_collection(self):
        import subprocess
        real_run = subprocess.run
        events = []
        def spy(args, **kwargs):
            if args[0] == "gh":
                events.append("dispatch")
                self.assertIn("refresh_market=false", args)
                return subprocess.CompletedProcess(args, 0)
            if "collect_integrated_minutes.py" in args:
                events.append("minutes")
                self.assertIn("daily_published=true", self.output.read_text())
            return real_run(args, **kwargs)
        with patch.dict(os.environ, {"PUBLISH_DAILY": "true"}), patch.object(subprocess, "run", side_effect=spy):
            w.execute("primary", clock())
        self.assertEqual(events, ["dispatch", "minutes"])
        self.assertIn("minutes_changed=true", self.output.read_text())

    def test_failed_daily_dispatch_keeps_collection_and_final_fallback(self):
        import subprocess
        real_run = subprocess.run
        def spy(args, **kwargs):
            if args[0] == "gh":
                raise subprocess.CalledProcessError(1, args)
            return real_run(args, **kwargs)
        with patch.dict(os.environ, {"PUBLISH_DAILY": "true"}), patch.object(subprocess, "run", side_effect=spy):
            w.execute("primary", clock())
        data = self.output.read_text()
        self.assertIn("daily_changed=true", data)
        self.assertIn("minutes_changed=true", data)
        self.assertNotIn("daily_published=true", data)

    def test_concurrent_main_push_rebases_then_publishes(self):
        import subprocess
        run = subprocess.run
        count = 0
        def race(args, **kwargs):
            nonlocal count
            if args[:3] == ["git", "push", "origin"]:
                count += 1
                if count == 1:
                    return subprocess.CompletedProcess(args, 1, "", "rejected (fetch first)")
            return run(args, **kwargs)
        with patch.object(subprocess, "run", side_effect=race):
            w.execute("primary", clock())
        self.assertEqual(count, 3)
        self.assertIn("daily_changed=true", self.output.read_text())
        self.assertIn("minutes_changed=true", self.output.read_text())

    def test_failed_push_does_not_request_pages(self):
        import subprocess
        self.git("remote", "set-url", "--push", "origin", str(Path.cwd() / "absent"))
        with self.assertRaises(subprocess.CalledProcessError):
            w.execute("primary", clock())
        self.assertFalse(self.output.exists())
        self.assertFalse(w.REPORT.exists())


    def test_diff_error_stops_before_commit(self):
        import subprocess
        def fake(args, **kwargs):
            return subprocess.CompletedProcess(args, 2 if args[1] == "diff" else 0)
        with patch.object(subprocess, "run", side_effect=fake), self.assertRaises(subprocess.CalledProcessError):
            w.save("daily")
        self.assertFalse(self.output.exists())

