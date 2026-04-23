"""Backend API tests for JoJo x Rick and Morty productivity app."""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://morty-moves.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


# ---- Root ----
def test_root(s):
    r = s.get(f"{API}/")
    assert r.status_code == 200
    assert "message" in r.json()


# ---- Tasks ----
class TestTasks:
    def test_task_crud(self, s):
        r = s.post(f"{API}/tasks", json={"title": "TEST_task_1", "category": "placement", "xp": 20})
        assert r.status_code == 200, r.text
        t = r.json()
        assert t["title"] == "TEST_task_1" and t["xp"] == 20 and t["completed"] is False
        tid = t["id"]

        r = s.get(f"{API}/tasks")
        assert r.status_code == 200
        assert any(x["id"] == tid for x in r.json())

        r = s.patch(f"{API}/tasks/{tid}", json={"completed": True})
        assert r.status_code == 200
        assert r.json()["completed"] is True

        r = s.delete(f"{API}/tasks/{tid}")
        assert r.status_code == 200 and r.json()["deleted"] == 1

    def test_patch_404(self, s):
        r = s.patch(f"{API}/tasks/nonexistent-id", json={"completed": True})
        assert r.status_code == 404


# ---- Habits ----
class TestHabits:
    def test_habit_flow(self, s):
        r = s.post(f"{API}/habits", json={"name": "TEST_habit", "icon": "zap"})
        assert r.status_code == 200
        hid = r.json()["id"]

        r = s.post(f"{API}/habits/{hid}/toggle")
        assert r.status_code == 200
        h = r.json()
        assert h["streak"] == 1 and h["completed_today"] is True

        r = s.get(f"{API}/habits")
        assert r.status_code == 200
        match = [x for x in r.json() if x["id"] == hid][0]
        assert match["completed_today"] is True

        # toggle off
        r = s.post(f"{API}/habits/{hid}/toggle")
        assert r.json()["completed_today"] is False

        r = s.delete(f"{API}/habits/{hid}")
        assert r.status_code == 200


# ---- DSA ----
class TestDSA:
    def test_dsa_flow(self, s):
        r = s.post(f"{API}/dsa", json={"title": "TEST_Two Sum", "difficulty": "easy", "topic": "array"})
        assert r.status_code == 200
        did = r.json()["id"]
        assert r.json()["difficulty"] == "easy"

        r = s.get(f"{API}/dsa")
        assert any(x["id"] == did for x in r.json())

        r = s.delete(f"{API}/dsa/{did}")
        assert r.status_code == 200 and r.json()["deleted"] == 1


# ---- Pomodoro ----
class TestPomodoro:
    def test_pomo(self, s):
        r = s.post(f"{API}/pomodoro", json={"duration_minutes": 25, "label": "focus"})
        assert r.status_code == 200
        assert r.json()["duration_minutes"] == 25

        r = s.get(f"{API}/pomodoro")
        assert r.status_code == 200
        assert isinstance(r.json(), list)


# ---- Rizz ----
class TestRizz:
    def test_rizz_flow(self, s):
        r = s.post(f"{API}/rizz", json={"title": "TEST_ask out", "difficulty": "A", "xp": 50})
        assert r.status_code == 200
        q = r.json()
        assert q["difficulty"] == "A" and q["completed"] is False
        qid = q["id"]

        r = s.post(f"{API}/rizz/{qid}/complete")
        assert r.status_code == 200 and r.json()["completed"] is True

        r = s.get(f"{API}/rizz")
        assert any(x["id"] == qid and x["completed"] for x in r.json())

        r = s.delete(f"{API}/rizz/{qid}")
        assert r.status_code == 200

    def test_rizz_complete_404(self, s):
        r = s.post(f"{API}/rizz/no-such-id/complete")
        assert r.status_code == 404


# ---- Journal ----
class TestJournal:
    def test_journal_flow(self, s):
        r = s.post(f"{API}/journal", json={"content": "TEST_entry", "mood": "fired_up"})
        assert r.status_code == 200
        eid = r.json()["id"]
        assert r.json()["mood"] == "fired_up"

        r = s.get(f"{API}/journal")
        assert any(x["id"] == eid for x in r.json())

        r = s.delete(f"{API}/journal/{eid}")
        assert r.status_code == 200


# ---- Stats ----
class TestStats:
    def test_stats_shape_and_update(self, s):
        r = s.get(f"{API}/stats")
        assert r.status_code == 200
        d = r.json()
        for k in ["xp", "level", "xp_in_level", "xp_to_next", "tasks_today", "dsa_total", "dsa_easy", "dsa_medium", "dsa_hard", "rizz_done", "best_streak"]:
            assert k in d, f"missing {k}"
        assert d["xp_to_next"] == 200

        xp_before = d["xp"]
        r = s.post(f"{API}/tasks", json={"title": "TEST_xp_task", "xp": 10})
        tid = r.json()["id"]
        s.patch(f"{API}/tasks/{tid}", json={"completed": True})

        r = s.get(f"{API}/stats")
        assert r.json()["xp"] >= xp_before + 10
        s.delete(f"{API}/tasks/{tid}")


# ---- AI Chat ----
class TestChat:
    def test_chat_clear_send_history(self, s):
        s.delete(f"{API}/chat/history")

        r = s.post(f"{API}/chat", json={"message": "Give me one DSA tip in 20 words."}, timeout=90)
        assert r.status_code == 200, r.text
        assert r.json()["role"] == "assistant"
        assert len(r.json()["content"]) > 0

        time.sleep(1)
        r = s.get(f"{API}/chat/history")
        assert r.status_code == 200
        msgs = r.json()
        assert len(msgs) >= 2
        assert msgs[0]["role"] == "user"
        assert msgs[-1]["role"] == "assistant"

        r = s.delete(f"{API}/chat/history")
        assert r.status_code == 200
        assert s.get(f"{API}/chat/history").json() == []
