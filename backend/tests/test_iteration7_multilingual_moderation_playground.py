"""Iteration 7 focused regression: i18n pack, multilingual lessons, prewarm, moderation analytics, and community moderation/report flow."""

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
    """Shared requests session for API integration tests."""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _create_user(api_client, language: str = "en"):
    seed = (int(time.time() * 1_000_000) + int(uuid.uuid4().hex[:8], 16)) % 1_000_000_000
    phone = f"0{seed:09d}"
    payload = {
        "name": f"TEST_ITER7_{language}_{uuid.uuid4().hex[:6]}",
        "phone": phone,
        "password": "Test@12345",
        "language": language,
    }
    response = api_client.post(f"{API_BASE}/auth/signup", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["phone"] == phone
    assert data["user"]["language"] == language
    return data["token"], data["user"]


def _fetch_profile_xp(api_client, token: str) -> int:
    profile = api_client.get(f"{API_BASE}/profile", headers=_auth_headers(token))
    assert profile.status_code == 200
    return int(profile.json()["user"]["xp"])


def _earn_xp(api_client, token: str, target_xp: int):
    courses_response = api_client.get(f"{API_BASE}/courses", params={"language": "en"})
    assert courses_response.status_code == 200
    courses = courses_response.json()
    assert isinstance(courses, list) and courses

    answer = "help family work learn network server request response Dim MsgBox If Then Else End If color font-size const alert"

    for course in courses:
        for lesson in course.get("lessons", []):
            completion = api_client.post(
                f"{API_BASE}/lessons/complete",
                json={"course_id": course["id"], "lesson_id": lesson["id"], "answer": answer},
                headers=_auth_headers(token),
            )
            assert completion.status_code == 200
            if _fetch_profile_xp(api_client, token) >= target_xp:
                return


# i18n endpoint module: validate /i18n/ui-pack returns translated key map shape
def test_i18n_ui_pack_returns_key_value_map(api_client):
    sample_keys = {
        "landing.startLearning": "Start Learning",
        "dashboard.title": "Learner Dashboard",
        "playground.vbChecklist": "Visual Basic checklist",
    }
    response = api_client.post(
        f"{API_BASE}/i18n/ui-pack",
        json={"language": "zu", "keys": sample_keys},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["language"] == "zu"
    assert set(payload["values"].keys()) == set(sample_keys.keys())
    assert all(isinstance(value, str) and len(value) > 0 for value in payload["values"].values())


# Lesson schema module: ensure detailed lesson fields are present in course payload and lesson payload
def test_lesson_payload_contains_detailed_fields(api_client):
    courses_response = api_client.get(f"{API_BASE}/courses", params={"language": "en"})
    assert courses_response.status_code == 200
    courses = courses_response.json()
    first_course = courses[0]
    first_lesson = first_course["lessons"][0]

    assert isinstance(first_lesson.get("steps"), list)
    assert len(first_lesson["steps"]) >= 1
    assert isinstance(first_lesson.get("worksheet_text"), str) and len(first_lesson["worksheet_text"]) > 10
    assert isinstance(first_lesson.get("quiz_question"), str) and len(first_lesson["quiz_question"]) > 5
    assert isinstance(first_lesson.get("quiz_options"), list) and len(first_lesson["quiz_options"]) >= 2
    assert isinstance(first_lesson.get("quiz_answer"), str) and len(first_lesson["quiz_answer"]) > 0
    assert isinstance(first_lesson.get("video_title"), str) and len(first_lesson["video_title"]) > 5
    assert isinstance(first_lesson.get("video_placeholder_url"), str) and first_lesson["video_placeholder_url"].startswith("http")

    lesson_response = api_client.get(
        f"{API_BASE}/lessons/{first_course['id']}/{first_lesson['id']}",
        params={"language": "af"},
    )
    assert lesson_response.status_code == 200
    lesson_data = lesson_response.json()
    assert isinstance(lesson_data.get("steps"), list) and len(lesson_data["steps"]) >= 1
    assert isinstance(lesson_data.get("worksheet_text"), str)
    assert isinstance(lesson_data.get("quiz_options"), list) and len(lesson_data["quiz_options"]) >= 2
    assert isinstance(lesson_data.get("video_placeholder_url"), str) and lesson_data["video_placeholder_url"].startswith("http")


# Localization module: verify /courses and /lessons language query supports all 11 SA languages
def test_courses_and_lessons_localize_for_all_11_languages(api_client):
    baseline = api_client.get(f"{API_BASE}/courses", params={"language": "en"})
    assert baseline.status_code == 200
    courses_en = baseline.json()
    first_course = courses_en[0]
    first_lesson = first_course["lessons"][0]

    for code in LANG_CODES:
        localized_courses_response = api_client.get(f"{API_BASE}/courses", params={"language": code})
        assert localized_courses_response.status_code == 200
        localized_courses = localized_courses_response.json()
        assert localized_courses[0]["id"] == first_course["id"]
        localized_lesson = localized_courses[0]["lessons"][0]
        assert isinstance(localized_lesson["title"], str) and len(localized_lesson["title"]) > 0
        assert isinstance(localized_lesson["explanation"], str) and len(localized_lesson["explanation"]) > 10

        lesson_response = api_client.get(
            f"{API_BASE}/lessons/{first_course['id']}/{first_lesson['id']}",
            params={"language": code},
        )
        assert lesson_response.status_code == 200
        lesson_data = lesson_response.json()
        assert lesson_data["id"] == first_lesson["id"]
        assert isinstance(lesson_data.get("quiz_question"), str)


# Translation module: prewarm endpoint authorization and translated_items response
def test_translation_prewarm_authorization_and_success(api_client):
    low_token, _ = _create_user(api_client, "en")
    low_response = api_client.post(
        f"{API_BASE}/translations/prewarm",
        params={"language": "all"},
        headers=_auth_headers(low_token),
    )
    assert low_response.status_code == 403

    eligible_token, _ = _create_user(api_client, "en")
    _earn_xp(api_client, eligible_token, target_xp=50)
    assert _fetch_profile_xp(api_client, eligible_token) >= 50

    success_response = api_client.post(
        f"{API_BASE}/translations/prewarm",
        params={"language": "all"},
        headers=_auth_headers(eligible_token),
    )
    assert success_response.status_code == 200
    payload = success_response.json()
    assert payload["language"] == "all-11"
    assert isinstance(payload["translated_items"], int)
    assert payload["translated_items"] >= 1


# Moderation module: authorization and analytics/queue data checks
def test_moderation_analytics_and_queue_authorization_and_data(api_client):
    owner_token, _ = _create_user(api_client)
    low_token, _ = _create_user(api_client)
    moderator_token, _ = _create_user(api_client)
    reporter1_token, _ = _create_user(api_client)
    reporter2_token, _ = _create_user(api_client)

    created = api_client.post(
        f"{API_BASE}/community/posts",
        json={"title": f"TEST_ITER7_MOD_{uuid.uuid4().hex[:8]}", "content": "queue data seed", "category": "help"},
        headers=_auth_headers(owner_token),
    )
    assert created.status_code == 200
    post_id = created.json()["id"]

    rep1 = api_client.post(
        f"{API_BASE}/community/posts/{post_id}/report",
        json={"reason": "spam"},
        headers=_auth_headers(reporter1_token),
    )
    assert rep1.status_code == 200
    rep2 = api_client.post(
        f"{API_BASE}/community/posts/{post_id}/report",
        json={"reason": "abuse"},
        headers=_auth_headers(reporter2_token),
    )
    assert rep2.status_code == 200

    forbidden_analytics = api_client.get(f"{API_BASE}/community/moderation/analytics", headers=_auth_headers(low_token))
    assert forbidden_analytics.status_code == 403
    forbidden_queue = api_client.get(f"{API_BASE}/community/moderation/posts", headers=_auth_headers(low_token))
    assert forbidden_queue.status_code == 403

    _earn_xp(api_client, moderator_token, target_xp=250)
    assert _fetch_profile_xp(api_client, moderator_token) >= 250

    analytics_response = api_client.get(f"{API_BASE}/community/moderation/analytics", headers=_auth_headers(moderator_token))
    assert analytics_response.status_code == 200
    analytics = analytics_response.json()
    assert isinstance(analytics.get("total_posts"), int)
    assert isinstance(analytics.get("daily_trend"), list)
    assert isinstance(analytics.get("top_reported_categories"), list)

    queue_response = api_client.get(
        f"{API_BASE}/community/moderation/posts",
        params={"status_filter": "all", "category": "all", "search": ""},
        headers=_auth_headers(moderator_token),
    )
    assert queue_response.status_code == 200
    queue_posts = queue_response.json()
    assert any(item["id"] == post_id for item in queue_posts)


# Community module: report threshold and moderator action regression after dashboard additions
def test_community_report_and_moderate_actions_regression(api_client):
    owner_token, _ = _create_user(api_client)
    reporter1_token, _ = _create_user(api_client)
    reporter2_token, _ = _create_user(api_client)
    reporter3_token, _ = _create_user(api_client)
    moderator_token, _ = _create_user(api_client)

    created = api_client.post(
        f"{API_BASE}/community/posts",
        json={"title": f"TEST_ITER7_REPORT_{uuid.uuid4().hex[:8]}", "content": "safe content", "category": "general"},
        headers=_auth_headers(owner_token),
    )
    assert created.status_code == 200
    post_id = created.json()["id"]

    r1 = api_client.post(f"{API_BASE}/community/posts/{post_id}/report", json={"reason": "abuse"}, headers=_auth_headers(reporter1_token))
    assert r1.status_code == 200
    assert r1.json()["status"] == "visible"

    r2 = api_client.post(f"{API_BASE}/community/posts/{post_id}/report", json={"reason": "spam"}, headers=_auth_headers(reporter2_token))
    assert r2.status_code == 200
    assert r2.json()["status"] == "visible"

    r3 = api_client.post(f"{API_BASE}/community/posts/{post_id}/report", json={"reason": "harmful"}, headers=_auth_headers(reporter3_token))
    assert r3.status_code == 200
    assert r3.json()["status"] == "hidden"

    _earn_xp(api_client, moderator_token, target_xp=250)
    assert _fetch_profile_xp(api_client, moderator_token) >= 250

    restore = api_client.post(
        f"{API_BASE}/community/posts/{post_id}/moderate",
        json={"action": "restore", "note": "iter7-restore"},
        headers=_auth_headers(moderator_token),
    )
    assert restore.status_code == 200
    assert restore.json()["status"] == "visible"

    remove = api_client.post(
        f"{API_BASE}/community/posts/{post_id}/moderate",
        json={"action": "remove", "note": "iter7-remove"},
        headers=_auth_headers(moderator_token),
    )
    assert remove.status_code == 200
    assert remove.json()["status"] == "removed"