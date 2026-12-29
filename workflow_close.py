"""Run after acquiring the workflow lock and checking out current main."""
import datetime as dt
import json
import os
import subprocess
import sys
from pathlib import Path

KST = dt.timezone(dt.timedelta(hours=9))
UN = Path("integrated")
REPORT = UN / "minute-report.json"


def read(path):
    path = Path(path)
    if not path.exists():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise ValueError(f"Invalid snapshot: {path}")
    return data


def iso(value):
    if dt.date.fromisoformat(value).isoformat() != value:
        raise ValueError("Expected YYYY-MM-DD")
    return value


def public_due(now):
    """Use the successful observation time, never relabel the trading date."""
    latest, status = read("latest.json"), read("update-status.json")
    if status.get("ok") is not True or not latest.get("as_of"):
        return True
    stamp = dt.datetime.fromisoformat(latest["as_of"])
    if stamp.tzinfo is None or stamp > now or status.get("attempted_at") != latest["as_of"]:
        return True
    # A delayed evening trigger may arrive in the small hours of the next day.
    if now.hour < 8:
        start = (now - dt.timedelta(days=1)).replace(hour=20, minute=1)
    elif now.time() >= dt.time(20, 1):
        start = now.replace(hour=20, minute=1)
    elif now.time() >= dt.time(15, 31):
        start = now.replace(hour=15, minute=31)
    else:
        return True
    start = start.replace(second=0, microsecond=0)
    if latest.get("date") != start.date().isoformat():
        return True  # stale observations must not suppress a recovery
    return stamp < start


def box_due():
    """Repair a missing/stale cache even after the public JSON was pushed."""
    latest = read("latest.json")
    index = read("box-history/index.json")
    return (not index or index.get("date") != latest.get("date")
            or index.get("checked_at", "") < latest.get("as_of", "")
            or bool(index.get("market_errors"))
            or not index.get("listed") or index.get("listed_current") != index["listed"])


def leaders_due():
    from leader_targets import tracked, verified_today
    day = iso(read("latest.json")["date"])
    report = read("price-clusters.json")
    if report.get("date") != day or report.get("complete") is not True:
        return True
    selected = {code: row["selectedDate"] for code, row in tracked(Path("."), day).items()}
    saved = {row["code"]: row.get("selectedDate") for row in report.get("results", [])}
    return saved != selected or set(verified_today(Path("."), day)) != set(selected)


def run(script, *args):
    subprocess.run([sys.executable, script, *args], check=True)


def save(stage):
    """Push only the stage's output. Publish daily promptly after a successful push."""
    def git(*args):
        subprocess.run(["git", *args], check=True)

    if stage == "daily":
        git("add", "integrated")
    else:
        git("add", str(REPORT))
        if (UN / "intraday").exists():
            git("add", "integrated/intraday")
    diff = subprocess.run(["git", "diff", "--cached", "--quiet"])
    if diff.returncode == 0:
        return
    if diff.returncode != 1:
        diff.check_returncode()
    git("config", "user.name", "KIS Integrated")
    git("config", "user.email", "action@github.com")
    git("commit", "-m", f"data: integrated {stage} observations")
    # KRX and UN can now finish independently. A concurrent ordinary push
    # must not lose the daily result: rebase and retry a non-fast-forward
    # rejection only. Any rebase conflict or auth/network failure stops.
    for attempt in range(3):
        git("pull", "--rebase", "origin", "main")
        pushed = subprocess.run(["git", "push", "origin", "HEAD:main"],
                                capture_output=True, text=True)
        if pushed.returncode == 0:
            break
        message = pushed.stderr.lower()
        if attempt == 2 or not any(mark in message for mark in
                ("non-fast-forward", "fetch first", "cannot lock ref")):
            pushed.check_returncode()
        print("Concurrent main update, rebasing saved stage before retry")
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as out:
        print("changed=true", file=out)
        print(f"{stage}_changed=true", file=out)
        if stage == "daily" and os.environ.get("PUBLISH_DAILY") == "true":
            # Daily Pages must not wait for lengthy minute collection.
            # The final workflow step retries a failed dispatch.
            try:
                subprocess.run(["gh", "workflow", "run", "scan-and-deploy.yml",
                                "--ref", "main", "-f", "refresh_market=false",
                                "-f", "collect_leader_minutes=false"], check=True)
            except (OSError, subprocess.CalledProcessError):
                print("::warning::Daily Pages dispatch failed; will retry after collection")
            else:
                print("daily_published=true", file=out)


def snapshot(day):
    coverage = read(UN / "coverage.json")
    latest = read(UN / "latest.json")
    mid = read(UN / "150b.json")
    dates = [iso(doc["date"]) for doc in (coverage, latest, mid) if doc]
    valid, total = coverage.get("valid", 0), coverage.get("universe", 0)
    ready = (dates == [day] * 3 and bool(latest.get("as_of"))
             and 0 < valid <= total and valid * 100 >= total * 98)
    return max(dates, default=""), ready, latest.get("as_of")


def complete(report):
    return (report.get("complete") is True and report.get("expected", 0) > 0
            and report.get("reconciled") == report["expected"]
            and report.get("partial") == report.get("failed") == 0)


def execute(mode, now, *, target="", bootstrap=False, force=False):
    today = now.date().isoformat()
    manual = mode == "manual"
    if mode == "minutes":
        day = iso(read(UN / "latest.json")["date"])
    elif manual:
        day = iso(target or today)
    elif mode in ("primary", "retry"):
        day = iso(read("latest.json")["date"])
        bootstrap = force = False
        # Never collect a stale public trading date after a failed refresh.
        window_day = (now - dt.timedelta(days=1)).date().isoformat() if now.hour < 8 else today
        if day != window_day:
            print("Skip: no confirmed trading date for this window", day)
            return
    else:
        raise ValueError("Unknown mode")
    if day > today or (day == today and now.hour < 20):
        if manual or mode == "minutes":
            raise ValueError("Future date or open market")
        print("Skip: session not closed", day)
        return

    newest, ready, stamp = snapshot(day)
    if newest > day:
        if manual or mode == "minutes":
            raise ValueError("Refusing to overwrite a newer UN snapshot")
        print("Skip: newer UN snapshot exists", newest)
        return

    collect_daily = not ready or (manual and (force or bootstrap))
    if mode == "minutes" and not ready:
        raise RuntimeError("Manual minutes require a verified UN daily snapshot")
    if collect_daily:
        # Blank manual target keeps the collector's own holiday/calendar check.
        args = [] if manual and not target else ["--date", day]
        if bootstrap:
            args.append("--bootstrap")
        run("collect_integrated_daily.py", *args)
        _, ready, updated = snapshot(day)
        if manual and not target and updated == stamp:
            print("No new trading day confirmed")
            return
        if not ready or updated == stamp:
            raise RuntimeError("UN daily snapshot was not refreshed")
        stamp = updated
    # Run before the minutes/no-op branch, including recovery of a missing selection.
    # Historical summary-only snapshots do not contain the scanner input.
    selection = read(UN / "leader-selection.json")
    select_daily = "rows" in read(UN / "latest.json") and (
        selection.get("date") != day or
        (selection.get("selectionMode") == "rules" and
         (selection.get("as_of") != stamp or not (UN / "leader-history" / (day + ".json")).exists()))
    )
    if select_daily:
        subprocess.run(["node", "select_integrated.mjs"], check=True)
    if collect_daily or select_daily:
        save("daily")

    report = read(REPORT)
    same = (report.get("date") == day and report.get("probe") is False
            and report.get("dailyAsOf", stamp) == stamp)
    if same and not collect_daily and mode != "minutes":
        if complete(report) or mode != "retry" or report.get("retryAttempted") is True:
            print("Skip: no further automatic work", day, "complete =", complete(report))
            return

    run("collect_integrated_minutes.py")
    report = read(REPORT)
    if report.get("date") != day or report.get("probe") is not False:
        raise RuntimeError("Invalid UN minute report")
    report.update(dailyAsOf=stamp, retryAttempted=(mode == "retry"))
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    save("minutes")
    print("UN minute coverage:", day, report.get("reconciled"), "/", report.get("expected"))
    if not complete(report):
        raise RuntimeError("Incomplete minutes: diagnostics retained")


if __name__ == "__main__":
    now = dt.datetime.now(KST)
    env = os.environ
    command = sys.argv[1]
    if command == "leaders":
        print(str(leaders_due()).lower())
    elif command in ("public", "box"):
        due = env.get("FORCE") == "true" or (public_due(now) if command == "public" else box_due())
        with open(env["GITHUB_OUTPUT"], "a", encoding="utf-8") as out:
            print("refresh=" + str(due).lower(), file=out)
    else:
        execute(command, now, target=env.get("TARGET", ""),
                bootstrap=env.get("BOOTSTRAP") == "true", force=env.get("FORCE") == "true")

