"""KodeMamas backend API tests."""
import os
import uuid
import time
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://learn-mobile-za.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def new_user(client):
    email = f"test_{uuid.uuid4().hex[:8]}@example.com"
    payload = {"name": "TEST Thandi", "email": email, "password": "TestPass123!", "language": "en"}
    r = client.post(f"{API}/auth/register", json=payload, timeout=30)
    assert r.status_code == 200, r.text
    data = r.json()
    return {"email": email, "password": payload["password"], "token": data["token"], "user": data["user"]}


@pytest.fixture(scope="session")
def auth_headers(new_user):
    return {"Authorization": f"Bearer {new_user['token']}"}


# ---- Tracks & Lessons ----
class TestTracks:
    def test_list_tracks(self, client):
        r = client.get(f"{API}/tracks", timeout=30)
        assert r.status_code == 200
        tracks = r.json()
        assert isinstance(tracks, list)
        ids = [t["id"] for t in tracks]
        assert "track-html" in ids and "track-css" in ids and "track-python" in ids
        assert len(tracks) == 3

    def test_html_lessons(self, client):
        r = client.get(f"{API}/tracks/track-html/lessons", timeout=30)
        assert r.status_code == 200
        lessons = r.json()
        assert len(lessons) == 3
        assert all(l["track_id"] == "track-html" for l in lessons)

    def test_get_lesson_html1(self, client):
        r = client.get(f"{API}/lessons/html-1", timeout=30)
        assert r.status_code == 200
        lesson = r.json()
        assert lesson["id"] == "html-1"
        assert "steps" in lesson and len(lesson["steps"]) > 0
        types = {s["type"] for s in lesson["steps"]}
        assert {"text", "code", "quiz"}.issubset(types)

    def test_get_lesson_not_found(self, client):
        r = client.get(f"{API}/lessons/does-not-exist", timeout=30)
        assert r.status_code == 404


# ---- Auth ----
class TestAuth:
    def test_register_returns_token_and_user(self, new_user):
        assert new_user["token"]
        u = new_user["user"]
        assert u["xp"] == 0
        assert u["streak"] == 0
        assert "password_hash" not in u
        assert "_id" not in u

    def test_register_duplicate_rejected(self, client, new_user):
        r = client.post(f"{API}/auth/register", json={
            "name": "x", "email": new_user["email"], "password": "whatever"
        }, timeout=30)
        assert r.status_code == 400

    def test_login_success(self, client, new_user):
        r = client.post(f"{API}/auth/login", json={
            "email": new_user["email"], "password": new_user["password"]
        }, timeout=30)
        assert r.status_code == 200
        assert "token" in r.json() and "user" in r.json()

    def test_login_wrong_password(self, client, new_user):
        r = client.post(f"{API}/auth/login", json={
            "email": new_user["email"], "password": "wrongpass"
        }, timeout=30)
        assert r.status_code == 401

    def test_me_with_token(self, client, auth_headers, new_user):
        r = client.get(f"{API}/auth/me", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        assert r.json()["email"] == new_user["email"]

    def test_me_without_token(self, client):
        r = client.get(f"{API}/auth/me", timeout=30)
        assert r.status_code in (401, 403)

    def test_seeded_thandi_login(self, client):
        r = client.post(f"{API}/auth/login", json={
            "email": "thandi@test.com", "password": "password123"
        }, timeout=30)
        # Not required, so skip if not seeded
        if r.status_code != 200:
            pytest.skip(f"Seeded thandi@test.com not available: {r.status_code}")
        assert "token" in r.json()


# ---- Progress & Completion ----
class TestProgress:
    def test_complete_lesson_awards_xp(self, client, auth_headers):
        r = client.post(f"{API}/lessons/complete", headers=auth_headers,
                        json={"lesson_id": "html-1", "quiz_correct": True}, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["xp_gained"] == 20
        assert data["total_xp"] == 20
        assert data["streak"] >= 1
        assert data["level"]["level"] >= 1
        assert "first_lesson" in data["new_badges"]

    def test_complete_again_no_xp(self, client, auth_headers):
        r = client.post(f"{API}/lessons/complete", headers=auth_headers,
                        json={"lesson_id": "html-1"}, timeout=30)
        assert r.status_code == 200
        assert r.json()["xp_gained"] == 0

    def test_progress_endpoint(self, client, auth_headers):
        r = client.get(f"{API}/progress", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert data["xp"] >= 20
        assert "html-1" in data["completed_lessons"]
        assert "level" in data

    def test_complete_invalid_lesson(self, client, auth_headers):
        r = client.post(f"{API}/lessons/complete", headers=auth_headers,
                        json={"lesson_id": "bogus"}, timeout=30)
        assert r.status_code == 404

    def test_complete_requires_auth(self, client):
        r = client.post(f"{API}/lessons/complete", json={"lesson_id": "html-1"}, timeout=30)
        assert r.status_code in (401, 403)


# ---- Tutor (AI) ----
class TestTutor:
    def test_tutor_chat_returns_reply(self, client, auth_headers):
        r = client.post(f"{API}/tutor/chat", headers=auth_headers,
                        json={"message": "What is HTML?"}, timeout=90)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data.get("session_id")
        assert data.get("reply") and isinstance(data["reply"], str)
        assert len(data["reply"]) > 10
        TestTutor.session_id = data["session_id"]

    def test_tutor_chat_requires_auth(self, client):
        r = client.post(f"{API}/tutor/chat", json={"message": "hi"}, timeout=30)
        assert r.status_code in (401, 403)

    def test_tutor_sessions_list(self, client, auth_headers):
        time.sleep(1)
        r = client.get(f"{API}/tutor/sessions", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        sessions = r.json()
        assert isinstance(sessions, list)
        assert len(sessions) >= 1

    def test_tutor_session_messages_persist(self, client, auth_headers):
        sid = getattr(TestTutor, "session_id", None)
        if not sid:
            pytest.skip("no session")
        r = client.get(f"{API}/tutor/sessions/{sid}/messages", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        msgs = r.json()
        roles = [m["role"] for m in msgs]
        assert "user" in roles and "assistant" in roles


# ---- i18n ----
class TestI18n:
    def test_i18n_zu(self, client):
        r = client.get(f"{API}/i18n/zu", timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert d["welcome"] == "Sawubona"
        assert "start_learning" in d

    def test_i18n_xh(self, client):
        r = client.get(f"{API}/i18n/xh", timeout=30)
        assert r.status_code == 200
        assert r.json()["welcome"] == "Molo"

    def test_i18n_fallback_en(self, client):
        r = client.get(f"{API}/i18n/unknown", timeout=30)
        assert r.status_code == 200
        assert r.json()["app_name"] == "KodeMamas"
