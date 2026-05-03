"""Iteration 8 finalization regression: API stability, auth, i18n pack behavior, lessons, multilingual, moderation."""

import os
import time
import uuid

import pytest
import requests
from dotenv import load_dotenv


load_dotenv("/app/frontend/.env")
BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")

if not BASE_URL:
    raise RuntimeError("REACT_APP_BACKEND_URL is required for API tests")

API_BASE = f"{BASE_URL.rstrip('/')}/api"
LANG_CODES = ["en", "zu", "xh", "st", "tn", "af", "nso", "ss", "ts", "ve", "nr"]


@pytest.fixture(scope="session")
def api_client():
    """Shared requests session for public API checks."""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _create_user(api_client, language: str = "en"):
    # Auth module: unique signup and login verification
    seed = (int(time.time() * 1_000_000) + int(uuid.uuid4().hex[:8], 16)) % 1_000_000_000
    phone = f"0{seed:09d}"
    password = "Test@12345"
    payload = {
        "name": f"TEST_ITER8_{language}_{uuid.uuid4().hex[:6]}",
        "phone": phone,
        "password": password,
        "language": language,
    }
    signup = api_client.post(f"{API_BASE}/auth/signup", json=payload)
    assert signup.status_code == 200
    signup_data = signup.json()
    assert signup_data["user"]["phone"] == phone
    assert signup_data["user"]["language"] == language
    assert isinstance(signup_data.get("token"), str) and len(signup_data["token"]) > 10

    login = api_client.post(f"{API_BASE}/auth/login", json={"phone": phone, "password": password})
    assert login.status_code == 200
    login_data = login.json()
    assert login_data["user"]["phone"] == phone
    assert isinstance(login_data.get("token"), str) and len(login_data["token"]) > 10
    return login_data["token"], login_data["user"]


def _fetch_profile(api_client, token: str) -> dict:
    response = api_client.get(f"{API_BASE}/profile", headers=_auth_headers(token))
    assert response.status_code == 200
    payload = response.json()
    assert "user" in payload and payload["user"]["id"]
    return payload["user"]


def _earn_xp(api_client, token: str, target_xp: int):
    # Progress module: complete lessons until reaching moderation threshold
    courses_response = api_client.get(f"{API_BASE}/courses", params={"language": "en"})
    assert courses_response.status_code == 200
    courses = courses_response.json()
    assert isinstance(courses, list) and len(courses) >= 1

    answer = "help family work learn network server request response Dim MsgBox If Then Else End If color font-size const alert"
    for course in courses:
        for lesson in course.get("lessons", []):
            completion = api_client.post(
                f"{API_BASE}/lessons/complete",
                json={"course_id": course["id"], "lesson_id": lesson["id"], "answer": answer},
                headers=_auth_headers(token),
            )
            assert completion.status_code == 200
            profile = _fetch_profile(api_client, token)
            if int(profile.get("xp", 0)) >= target_xp:
                return


def test_public_api_stability_for_root_and_languages(api_client):
    # Stability module: no intermittent 502 on key public endpoints
    for _ in range(6):
        root = api_client.get(f"{API_BASE}/")
        assert root.status_code == 200
        root_payload = root.json()
        assert "message" in root_payload

        languages = api_client.get(f"{API_BASE}/languages")
        assert languages.status_code == 200
        language_payload = languages.json()
        assert isinstance(language_payload, list)
        assert len(language_payload) == 11
        assert {item["code"] for item in language_payload} == set(LANG_CODES)


def test_i18n_ui_pack_non_blocking_returns_fast(api_client):
    # i18n module: endpoint should respond quickly and not block while background translation runs
    keys = {
        f"iter8.dynamic.{uuid.uuid4().hex[:8]}": "Start Learning",
        f"iter8.dynamic.{uuid.uuid4().hex[:8]}": "Moderation Analytics",
    }
    started = time.perf_counter()
    response = api_client.post(f"{API_BASE}/i18n/ui-pack", json={"language": "ts", "keys": keys})
    elapsed = time.perf_counter() - started

    assert response.status_code == 200
    payload = response.json()
    assert payload["language"] == "ts"
    assert set(payload["values"].keys()) == set(keys.keys())
    assert elapsed < 3.5
    assert payload.get("ready") in [True, False]

    # Retry behavior: endpoint remains available and can eventually return ready true if cached.
    retry = api_client.post(f"{API_BASE}/i18n/ui-pack", json={"language": "ts", "keys": keys})
    assert retry.status_code == 200
    retry_payload = retry.json()
    assert retry_payload["language"] == "ts"
    assert set(retry_payload["values"].keys()) == set(keys.keys())


def test_detailed_lesson_schema_and_multilingual_responses(api_client):
    # Lessons module: detailed schema + 11-language course/lesson response coverage
    courses_response = api_client.get(f"{API_BASE}/courses", params={"language": "en"})
    assert courses_response.status_code == 200
    courses = courses_response.json()
    assert isinstance(courses, list) and len(courses) > 0

    course = courses[0]
    lesson = course["lessons"][0]
    assert isinstance(lesson.get("steps"), list) and len(lesson["steps"]) >= 1
    assert isinstance(lesson.get("worksheet_text"), str) and len(lesson["worksheet_text"]) > 10
    assert isinstance(lesson.get("quiz_question"), str) and len(lesson["quiz_question"]) > 5
    assert isinstance(lesson.get("quiz_options"), list) and len(lesson["quiz_options"]) >= 2
    assert isinstance(lesson.get("quiz_answer"), str) and len(lesson["quiz_answer"]) > 0
    assert isinstance(lesson.get("video_title"), str) and len(lesson["video_title"]) > 5
    assert isinstance(lesson.get("video_placeholder_url"), str) and lesson["video_placeholder_url"].startswith("http")

    for language in LANG_CODES:
        localized_courses = api_client.get(f"{API_BASE}/courses", params={"language": language})
        assert localized_courses.status_code == 200
        localized_courses_data = localized_courses.json()
        assert localized_courses_data[0]["id"] == course["id"]
        localized_lesson = localized_courses_data[0]["lessons"][0]
        assert isinstance(localized_lesson["title"], str) and len(localized_lesson["title"]) > 0
        assert isinstance(localized_lesson["explanation"], str) and len(localized_lesson["explanation"]) > 10

        localized_single = api_client.get(
            f"{API_BASE}/lessons/{course['id']}/{lesson['id']}",
            params={"language": language},
        )
        assert localized_single.status_code == 200
        localized_single_data = localized_single.json()
        assert localized_single_data["id"] == lesson["id"]
        assert isinstance(localized_single_data.get("steps"), list)
        assert isinstance(localized_single_data.get("quiz_question"), str)


def test_community_report_moderation_and_analytics(api_client):
    # Community moderation module: report threshold, moderation actions, analytics endpoint
    owner_token, _ = _create_user(api_client)
    reporter1_token, _ = _create_user(api_client)
    reporter2_token, _ = _create_user(api_client)
    reporter3_token, _ = _create_user(api_client)
    low_xp_token, _ = _create_user(api_client)
    moderator_token, _ = _create_user(api_client)

    create_response = api_client.post(
        f"{API_BASE}/community/posts",
        json={
            "title": f"TEST_ITER8_MOD_{uuid.uuid4().hex[:8]}",
            "content": "community moderation regression seed",
            "category": "help",
        },
        headers=_auth_headers(owner_token),
    )
    assert create_response.status_code == 200
    created_post = create_response.json()
    post_id = created_post["id"]
    assert created_post["status"] == "visible"
    assert created_post["report_count"] == 0

    r1 = api_client.post(f"{API_BASE}/community/posts/{post_id}/report", json={"reason": "spam"}, headers=_auth_headers(reporter1_token))
    assert r1.status_code == 200
    assert r1.json()["status"] == "visible"
    assert r1.json()["report_count"] == 1

    r2 = api_client.post(f"{API_BASE}/community/posts/{post_id}/report", json={"reason": "abuse"}, headers=_auth_headers(reporter2_token))
    assert r2.status_code == 200
    assert r2.json()["status"] == "visible"
    assert r2.json()["report_count"] == 2

    r3 = api_client.post(f"{API_BASE}/community/posts/{post_id}/report", json={"reason": "harmful"}, headers=_auth_headers(reporter3_token))
    assert r3.status_code == 200
    assert r3.json()["status"] == "hidden"
    assert r3.json()["report_count"] == 3

    forbidden_queue = api_client.get(f"{API_BASE}/community/moderation/posts", headers=_auth_headers(low_xp_token))
    assert forbidden_queue.status_code == 403
    forbidden_analytics = api_client.get(f"{API_BASE}/community/moderation/analytics", headers=_auth_headers(low_xp_token))
    assert forbidden_analytics.status_code == 403

    _earn_xp(api_client, moderator_token, 250)
    profile = _fetch_profile(api_client, moderator_token)
    assert int(profile.get("xp", 0)) >= 250

    queue = api_client.get(
        f"{API_BASE}/community/moderation/posts",
        params={"status_filter": "all", "category": "all", "search": ""},
        headers=_auth_headers(moderator_token),
    )
    assert queue.status_code == 200
    queue_posts = queue.json()
    assert any(item["id"] == post_id for item in queue_posts)

    restore = api_client.post(
        f"{API_BASE}/community/posts/{post_id}/moderate",
        json={"action": "restore", "note": "iter8 restore"},
        headers=_auth_headers(moderator_token),
    )
    assert restore.status_code == 200
    assert restore.json()["status"] == "visible"

    remove = api_client.post(
        f"{API_BASE}/community/posts/{post_id}/moderate",
        json={"action": "remove", "note": "iter8 remove"},
        headers=_auth_headers(moderator_token),
    )
    assert remove.status_code == 200
    assert remove.json()["status"] == "removed"

    analytics = api_client.get(f"{API_BASE}/community/moderation/analytics", headers=_auth_headers(moderator_token))
    assert analytics.status_code == 200
    analytics_payload = analytics.json()
    assert isinstance(analytics_payload.get("total_posts"), int)
    assert isinstance(analytics_payload.get("total_reports"), int)
    assert isinstance(analytics_payload.get("daily_trend"), list)
    assert isinstance(analytics_payload.get("top_reported_categories"), list)