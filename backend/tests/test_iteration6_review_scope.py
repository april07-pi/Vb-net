"""Focused review-scope tests: localization, prewarm auth, moderation/reporting, safety filter, and core regression."""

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
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _create_user(api_client, language: str = "en"):
    seed = (int(time.time() * 1_000_000) + int(uuid.uuid4().hex[:8], 16)) % 1_000_000_000
    phone = f"0{seed:09d}"
    payload = {
        "name": f"TEST_ITER6_{language}_{uuid.uuid4().hex[:6]}",
        "phone": phone,
        "password": "Test@12345",
        "language": language,
    }
    response = api_client.post(f"{API_BASE}/auth/signup", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["phone"] == phone
    return data["token"], data["user"]


def _fetch_courses(api_client, language: str = "en"):
    response = api_client.get(f"{API_BASE}/courses", params={"language": language})
    assert response.status_code == 200
    courses = response.json()
    assert isinstance(courses, list) and len(courses) >= 1
    return courses


def _earn_xp(api_client, token: str, target_xp: int):
    courses = _fetch_courses(api_client, "en")
    answer = "help family work learn network server request response Dim MsgBox If Then Else End If color font-size const alert"
    for course in courses:
        for lesson in course.get("lessons", []):
            completion = api_client.post(
                f"{API_BASE}/lessons/complete",
                json={"course_id": course["id"], "lesson_id": lesson["id"], "answer": answer},
                headers=_auth_headers(token),
            )
            assert completion.status_code == 200

            profile = api_client.get(f"{API_BASE}/profile", headers=_auth_headers(token))
            assert profile.status_code == 200
            xp = int(profile.json()["user"]["xp"])
            if xp >= target_xp:
                return xp

    profile = api_client.get(f"{API_BASE}/profile", headers=_auth_headers(token))
    assert profile.status_code == 200
    return int(profile.json()["user"]["xp"])


# Localization module checks for /courses and /lessons for all 11 SA language codes
def test_courses_and_lessons_localization_for_11_languages(api_client):
    baseline_courses = _fetch_courses(api_client, "en")
    first_course = baseline_courses[0]
    first_lesson = first_course["lessons"][0]

    for code in LANG_CODES:
        localized_courses = _fetch_courses(api_client, code)
        assert localized_courses[0]["id"] == first_course["id"]

        localized_lesson = localized_courses[0]["lessons"][0]
        assert isinstance(localized_lesson["title"], str) and len(localized_lesson["title"]) > 0
        assert isinstance(localized_lesson["explanation"], str) and len(localized_lesson["explanation"]) > 10
        assert isinstance(localized_lesson["exercise_prompt"], str) and len(localized_lesson["exercise_prompt"]) > 5

        lesson_response = api_client.get(
            f"{API_BASE}/lessons/{first_course['id']}/{first_lesson['id']}",
            params={"language": code},
        )
        assert lesson_response.status_code == 200
        lesson_data = lesson_response.json()
        assert lesson_data["id"] == first_lesson["id"]
        assert isinstance(lesson_data["explanation"], str) and len(lesson_data["explanation"]) > 10


# Translation prewarm endpoint authorization + successful prewarm for eligible user
def test_translation_prewarm_requires_xp_then_succeeds(api_client):
    low_token, _ = _create_user(api_client, "en")
    low_call = api_client.post(
        f"{API_BASE}/translations/prewarm",
        params={"language": "all"},
        headers=_auth_headers(low_token),
    )
    assert low_call.status_code == 403

    eligible_token, _ = _create_user(api_client, "en")
    xp = _earn_xp(api_client, eligible_token, target_xp=50)
    assert xp >= 50

    success_call = api_client.post(
        f"{API_BASE}/translations/prewarm",
        params={"language": "all"},
        headers=_auth_headers(eligible_token),
    )
    assert success_call.status_code == 200
    payload = success_call.json()
    assert payload["language"] == "all-11"
    assert isinstance(payload["translated_items"], int)
    assert payload["translated_items"] >= 1


# Community reporting checks: report counter increments and auto-hide threshold is applied
def test_community_reports_increment_and_auto_hide_threshold(api_client):
    owner_token, _ = _create_user(api_client)
    rep1_token, _ = _create_user(api_client)
    rep2_token, _ = _create_user(api_client)
    rep3_token, _ = _create_user(api_client)

    created = api_client.post(
        f"{API_BASE}/community/posts",
        json={"title": f"TEST_REPORT_{uuid.uuid4().hex[:8]}", "content": "safe community post", "category": "general"},
        headers=_auth_headers(owner_token),
    )
    assert created.status_code == 200
    post = created.json()

    r1 = api_client.post(f"{API_BASE}/community/posts/{post['id']}/report", json={"reason": "abuse"}, headers=_auth_headers(rep1_token))
    assert r1.status_code == 200
    assert r1.json()["report_count"] == 1
    assert r1.json()["status"] == "visible"

    r2 = api_client.post(f"{API_BASE}/community/posts/{post['id']}/report", json={"reason": "spam"}, headers=_auth_headers(rep2_token))
    assert r2.status_code == 200
    assert r2.json()["report_count"] == 2
    assert r2.json()["status"] == "visible"

    r3 = api_client.post(f"{API_BASE}/community/posts/{post['id']}/report", json={"reason": "harmful"}, headers=_auth_headers(rep3_token))
    assert r3.status_code == 200
    assert r3.json()["report_count"] == 3
    assert r3.json()["status"] == "hidden"


# Community moderation queue restrictions and moderation action application checks
def test_moderation_queue_restricted_by_xp_and_actions_apply(api_client):
    owner_token, _ = _create_user(api_client)
    low_token, _ = _create_user(api_client)
    moderator_token, _ = _create_user(api_client)

    queued_post = api_client.post(
        f"{API_BASE}/community/posts",
        json={"title": f"TEST_MOD_{uuid.uuid4().hex[:8]}", "content": "queue moderation target", "category": "help"},
        headers=_auth_headers(owner_token),
    )
    assert queued_post.status_code == 200
    post_id = queued_post.json()["id"]

    forbidden_queue = api_client.get(
        f"{API_BASE}/community/moderation/posts",
        headers=_auth_headers(low_token),
    )
    assert forbidden_queue.status_code == 403

    xp = _earn_xp(api_client, moderator_token, target_xp=250)
    assert xp >= 250

    hide_action = api_client.post(
        f"{API_BASE}/community/posts/{post_id}/moderate",
        json={"action": "hide", "note": "iter6-hide"},
        headers=_auth_headers(moderator_token),
    )
    assert hide_action.status_code == 200
    assert hide_action.json()["status"] == "hidden"

    queue_response = api_client.get(
        f"{API_BASE}/community/moderation/posts",
        params={"status_filter": "hidden", "category": "all", "search": ""},
        headers=_auth_headers(moderator_token),
    )
    assert queue_response.status_code == 200
    queue_posts = queue_response.json()
    assert any(item["id"] == post_id for item in queue_posts)

    restore_action = api_client.post(
        f"{API_BASE}/community/posts/{post_id}/moderate",
        json={"action": "restore", "note": "iter6-restore"},
        headers=_auth_headers(moderator_token),
    )
    assert restore_action.status_code == 200
    assert restore_action.json()["status"] == "visible"


# Community harmful-term filter should block unsafe post creation
def test_harmful_term_filter_blocks_unsafe_posts(api_client):
    token, _ = _create_user(api_client)
    blocked = api_client.post(
        f"{API_BASE}/community/posts",
        json={"title": "Please kill yourself", "content": "unsafe request", "category": "general"},
        headers=_auth_headers(token),
    )
    assert blocked.status_code == 400
    assert "blocked" in blocked.json().get("detail", "").lower()


# Core regression checks for auth + dashboard + profile still working after enhancements
def test_auth_dashboard_profile_regression(api_client):
    token, user = _create_user(api_client, language="zu")

    login = api_client.post(f"{API_BASE}/auth/login", json={"phone": user["phone"], "password": "Test@12345"})
    assert login.status_code == 200
    assert login.json()["user"]["id"] == user["id"]

    dashboard = api_client.get(f"{API_BASE}/dashboard", headers=_auth_headers(token))
    assert dashboard.status_code == 200
    dashboard_data = dashboard.json()
    assert isinstance(dashboard_data.get("missions"), list)
    assert isinstance(dashboard_data.get("welcome_message"), str) and len(dashboard_data["welcome_message"]) > 5

    profile = api_client.get(f"{API_BASE}/profile", headers=_auth_headers(token))
    assert profile.status_code == 200
    assert profile.json()["user"]["id"] == user["id"]
