"""Backend API tests for new Epoch / Deep Work / Blocks / Backlog / Reflection endpoints."""
import os
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
API = f"{BASE_URL}/api"
IST = ZoneInfo("Asia/Kolkata")


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


def _today_ist():
    return datetime.now(IST).date().isoformat()


# ---- /api/epoch/now ----
class TestEpochNow:
    def test_epoch_now_shape(self, s):
        r = s.get(f"{API}/epoch/now")
        assert r.status_code == 200, r.text
        d = r.json()
        for k in ["epoch_start", "epoch_day", "plan_day", "date_ist", "time_ist",
                  "theme", "sessions", "quote", "total_epoch_days"]:
            assert k in d, f"missing key {k}"
        assert d["total_epoch_days"] == 21
        assert d["date_ist"] == _today_ist()
        # HH:MM:SS
        assert len(d["time_ist"].split(":")) == 3
        assert isinstance(d["sessions"], list)
        assert 1 <= d["plan_day"] <= 21


# ---- /api/epoch/start ----
class TestEpochStart:
    def test_set_and_reflect_in_now(self, s):
        # set a known start_date → today, so epoch_day == 1 and plan_day == 1
        today = _today_ist()
        r = s.post(f"{API}/epoch/start", json={"start_date": today})
        assert r.status_code == 200
        assert r.json()["start_date"] == today

        r2 = s.get(f"{API}/epoch/now")
        d = r2.json()
        assert d["epoch_start"] == today
        assert d["epoch_day"] == 1
        assert d["plan_day"] == 1

    def test_epoch_day_grows(self, s):
        # set epoch_start to 5 days ago → epoch_day should be 6
        past = (datetime.now(IST).date() - timedelta(days=5)).isoformat()
        r = s.post(f"{API}/epoch/start", json={"start_date": past})
        assert r.status_code == 200
        d = s.get(f"{API}/epoch/now").json()
        assert d["epoch_day"] == 6
        assert d["plan_day"] == 6

        # reset to today after test
        s.post(f"{API}/epoch/start", json={"start_date": _today_ist()})


# ---- /api/epoch/plan/{day} ----
class TestEpochPlan:
    def test_plan_day_1(self, s):
        r = s.get(f"{API}/epoch/plan/1")
        assert r.status_code == 200
        d = r.json()
        assert d["day"] == 1
        assert "theme" in d and "sessions" in d

    def test_plan_day_21(self, s):
        r = s.get(f"{API}/epoch/plan/21")
        assert r.status_code == 200
        assert r.json()["day"] == 21

    def test_plan_day_out_of_range(self, s):
        for day in [0, 22, 100]:
            r = s.get(f"{API}/epoch/plan/{day}")
            assert r.status_code == 404, f"day {day} should 404, got {r.status_code}"


# ---- /api/epoch/strategy ----
class TestStrategy:
    def test_strategy_returned(self, s):
        r = s.get(f"{API}/epoch/strategy")
        assert r.status_code == 200
        d = r.json()
        assert isinstance(d, dict) and len(d) > 0


# ---- /api/blocks CRUD + autofill + defer/restore + rollover ----
class TestBlocks:
    @pytest.fixture(autouse=True)
    def _reset_epoch(self, s):
        # ensure epoch_start = today for deterministic epoch_day=1
        s.post(f"{API}/epoch/start", json={"start_date": _today_ist()})
        yield

    def test_autofill_creates_blocks(self, s):
        today = _today_ist()
        r = s.post(f"{API}/blocks/autofill", params={"date": today, "plan_day": 1})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["created"] >= 1
        assert d["date"] == today
        assert d["plan_day"] == 1

        # second autofill should wipe & recreate (same count)
        r2 = s.post(f"{API}/blocks/autofill", params={"date": today, "plan_day": 1})
        assert r2.json()["created"] == d["created"]

        # GET should list them, none deferred by default
        r3 = s.get(f"{API}/blocks", params={"date_filter": today})
        assert r3.status_code == 200
        blocks = r3.json()
        assert len(blocks) == d["created"]
        for b in blocks:
            assert b["deferred"] is False
            assert b["source"] == "auto"
            assert b["date"] == today
            assert 0 <= b["start_min"] < b["end_min"] <= 24 * 60

    def test_manual_block_crud(self, s):
        today = _today_ist()
        payload = {
            "date": today,
            "start_min": 9 * 60,
            "end_min": 10 * 60,
            "title": "TEST_manual_block",
            "category": "deep-cs",
            "topic": "Arrays",
        }
        r = s.post(f"{API}/blocks", json=payload)
        assert r.status_code == 200, r.text
        b = r.json()
        bid = b["id"]
        assert b["title"] == "TEST_manual_block"
        assert b["source"] == "manual"
        assert b["completed"] is False and b["deferred"] is False

        # PATCH start/end/title/completed
        r = s.patch(f"{API}/blocks/{bid}", json={
            "start_min": 10 * 60, "end_min": 11 * 60,
            "title": "TEST_manual_updated", "completed": True,
        })
        assert r.status_code == 200
        u = r.json()
        assert u["start_min"] == 600 and u["end_min"] == 660
        assert u["title"] == "TEST_manual_updated" and u["completed"] is True

        # GET verifies persistence
        r = s.get(f"{API}/blocks", params={"date_filter": today})
        got = [x for x in r.json() if x["id"] == bid][0]
        assert got["title"] == "TEST_manual_updated" and got["completed"] is True

        # DELETE
        r = s.delete(f"{API}/blocks/{bid}")
        assert r.status_code == 200 and r.json()["deleted"] == 1

    def test_patch_404(self, s):
        r = s.patch(f"{API}/blocks/no-such-id", json={"completed": True})
        assert r.status_code == 404

    def test_defer_and_restore(self, s):
        today = _today_ist()
        # create block
        r = s.post(f"{API}/blocks", json={
            "date": today, "start_min": 14 * 60, "end_min": 15 * 60,
            "title": "TEST_defer_block", "category": "dsa",
        })
        bid = r.json()["id"]

        # defer
        r = s.post(f"{API}/blocks/{bid}/defer")
        assert r.status_code == 200
        assert r.json()["deferred"] is True

        # should NOT appear in today list by default
        today_list = s.get(f"{API}/blocks", params={"date_filter": today}).json()
        assert not any(x["id"] == bid for x in today_list)

        # should appear in backlog
        backlog = s.get(f"{API}/backlog").json()
        assert any(x["id"] == bid for x in backlog)

        # include_deferred=true returns it
        incl = s.get(f"{API}/blocks", params={"date_filter": today, "include_deferred": "true"}).json()
        assert any(x["id"] == bid for x in incl)

        # restore with custom start_min → keeps duration (60 min)
        r = s.post(f"{API}/blocks/{bid}/restore", params={"start_min": 16 * 60})
        assert r.status_code == 200
        u = r.json()
        assert u["deferred"] is False
        assert u["date"] == today
        assert u["start_min"] == 16 * 60
        assert u["end_min"] == 17 * 60
        assert u["source"] == "backlog"

        # backlog no longer contains it
        backlog2 = s.get(f"{API}/backlog").json()
        assert not any(x["id"] == bid for x in backlog2)

        # cleanup
        s.delete(f"{API}/blocks/{bid}")

    def test_defer_404(self, s):
        r = s.post(f"{API}/blocks/no-such/defer")
        assert r.status_code == 404
        r = s.post(f"{API}/blocks/no-such/restore")
        assert r.status_code == 404

    def test_rollover(self, s):
        yesterday = (datetime.now(IST).date() - timedelta(days=1)).isoformat()
        # Seed 2 incomplete, 1 completed block on "yesterday"
        ids = []
        for i in range(2):
            r = s.post(f"{API}/blocks", json={
                "date": yesterday, "start_min": (9 + i) * 60, "end_min": (10 + i) * 60,
                "title": f"TEST_ro_incomplete_{i}", "category": "general",
            })
            ids.append(r.json()["id"])
        r = s.post(f"{API}/blocks", json={
            "date": yesterday, "start_min": 12 * 60, "end_min": 13 * 60,
            "title": "TEST_ro_complete", "category": "general",
        })
        cid = r.json()["id"]
        s.patch(f"{API}/blocks/{cid}", json={"completed": True})

        r = s.post(f"{API}/blocks/rollover", params={"from_date": yesterday})
        assert r.status_code == 200
        assert r.json()["moved_to_backlog"] >= 2
        assert r.json()["from_date"] == yesterday

        # incomplete ones should now be deferred
        backlog_ids = {x["id"] for x in s.get(f"{API}/backlog").json()}
        assert set(ids).issubset(backlog_ids)

        # cleanup
        for i in ids:
            s.delete(f"{API}/blocks/{i}")
        s.delete(f"{API}/blocks/{cid}")


# ---- /api/reflection ----
class TestReflection:
    def test_create_and_get_and_autodefers(self, s):
        today = _today_ist()
        # ensure epoch today
        s.post(f"{API}/epoch/start", json={"start_date": today})

        # Seed one incomplete block for today that should auto-defer
        r = s.post(f"{API}/blocks", json={
            "date": today, "start_min": 20 * 60, "end_min": 21 * 60,
            "title": "TEST_refl_pending", "category": "general",
        })
        bid = r.json()["id"]

        # Save reflection
        payload = {"rating": 4, "wins": "TEST_wins", "losses": "TEST_losses", "confusions": "TEST_conf"}
        r = s.post(f"{API}/reflection", json=payload)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["date"] == today
        assert d["rating"] == 4
        assert d["wins"] == "TEST_wins"

        # GET reflection
        r = s.get(f"{API}/reflection/{today}")
        assert r.status_code == 200
        got = r.json()
        assert got.get("rating") == 4
        assert got.get("wins") == "TEST_wins"

        # The seeded incomplete block should be deferred now
        backlog = s.get(f"{API}/backlog").json()
        match = [x for x in backlog if x["id"] == bid]
        assert match, "reflection POST should auto-defer incomplete blocks"
        assert match[0]["deferred"] is True

        # Upsert: POST again with different rating
        r = s.post(f"{API}/reflection", json={"rating": 5, "wins": "TEST_wins2"})
        assert r.status_code == 200
        got2 = s.get(f"{API}/reflection/{today}").json()
        assert got2["rating"] == 5 and got2["wins"] == "TEST_wins2"

        # cleanup block
        s.delete(f"{API}/blocks/{bid}")

    def test_get_reflection_empty(self, s):
        # A far-future date that won't have a reflection
        future = (datetime.now(IST).date() + timedelta(days=365)).isoformat()
        r = s.get(f"{API}/reflection/{future}")
        assert r.status_code == 200
        assert r.json() == {}
