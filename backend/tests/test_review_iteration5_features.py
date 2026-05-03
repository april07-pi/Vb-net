"""Review-specific regression tests for localization, community moderation/reporting, safety filters, and core flows."""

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


# Shared HTTP session fixture
@pytest.fixture(scope="session")
def api_client():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _create_user(api_client, language: str = "en"):
    seed = (int(time.time() * 1_000_000) + int(uuid.uuid4().hex[:8], 16)) % 1_000_000_000
    phone = f"0{seed:09d}"
    payload = {
        "name": f"TEST_ITER5_{language}_{uuid.uuid4().hex[:6]}",
        "phone": phone,
        "password": "Test@12345",
        "language": language,
    }
    response = api_client.post(f"{API_BASE}/auth/signup", json=payload)
    assert response.status_code == 200
    data = response.json()
    return data["token"], data["user"]


def _fetch_courses(api_client, language: str = "en"):
    response = api_client.get(f"{API_BASE}/courses", params={"language": language})
    assert response.status_code == 200
    courses = response.json()
    assert isinstance(courses, list) and len(courses) >= 1
    return courses


def _earn_moderator_xp(api_client, token: str):
    courses = _fetch_courses(api_client, "en")
    answer = "help family work learn Dim MsgBox If Then Else End If color font-size const let alert console.log network server request response"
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
    profile_data = profile.json()
    return int(profile_data["user"]["xp"])


# Localization: lessons/courses should return translated lesson body content for all 11 SA languages
def test_courses_and_lessons_return_localized_lesson_body_for_11_languages(api_client):
    english_courses = _fetch_courses(api_client, "en")
    first_course = english_courses[0]
    first_lesson = first_course["lessons"][0]
    baseline_explanation = first_lesson["explanation"]

    for language_code in LANG_CODES:
        localized_courses = _fetch_courses(api_client, language_code)
        assert localized_courses[0]["id"] == first_course["id"]
        localized_first_lesson = localized_courses[0]["lessons"][0]
        assert isinstance(localized_first_lesson["title"], str) and len(localized_first_lesson["title"]) > 0
        assert isinstance(localized_first_lesson["explanation"], str) and len(localized_first_lesson["explanation"]) > 10
        assert isinstance(localized_first_lesson["exercise_prompt"], str) and len(localized_first_lesson["exercise_prompt"]) > 5

        lesson_response = api_client.get(
            f"{API_BASE}/lessons/{first_course['id']}/{first_lesson['id']}",
            params={"language": language_code},
        )
        assert lesson_response.status_code == 200
        lesson_payload = lesson_response.json()
        assert isinstance(lesson_payload["explanation"], str) and len(lesson_payload["explanation"]) > 10
        if language_code != "en":
            assert lesson_payload["explanation"] != baseline_explanation


# Community reporting + auto-hide threshold
def test_community_reporting_auto_hides_post_at_threshold(api_client):
    author_token, _ = _create_user(api_client)
    reporter1_token, _ = _create_user(api_client)
    reporter2_token, _ = _create_user(api_client)
    reporter3_token, _ = _create_user(api_client)

    create_res = api_client.post(
        f"{API_BASE}/community/posts",
        json={"title": f"TEST_REPORT_{uuid.uuid4().hex[:8]}", "content": "harmless community message", "category": "general"},
        headers=_auth_headers(author_token),
    )
    assert create_res.status_code == 200
    post = create_res.json()
    assert post["status"] == "visible"

    report1 = api_client.post(
        f"{API_BASE}/community/posts/{post['id']}/report",
        json={"reason": "abuse"},
        headers=_auth_headers(reporter1_token),
    )
    assert report1.status_code == 200
    assert report1.json()["status"] == "visible"
    assert report1.json()["report_count"] == 1

    report2 = api_client.post(
        f"{API_BASE}/community/posts/{post['id']}/report",
        json={"reason": "spam"},
        headers=_auth_headers(reporter2_token),
    )
    assert report2.status_code == 200
    assert report2.json()["status"] == "visible"
    assert report2.json()["report_count"] == 2

    report3 = api_client.post(
        f"{API_BASE}/community/posts/{post['id']}/report",
        json={"reason": "harmful"},
        headers=_auth_headers(reporter3_token),
    )
    assert report3.status_code == 200
    assert report3.json()["status"] == "hidden"
    assert report3.json()["report_count"] == 3

    visible_feed = api_client.get(f"{API_BASE}/community/posts")
    assert visible_feed.status_code == 200
    visible_posts = visible_feed.json()
    assert all(item["id"] != post["id"] for item in visible_posts)


# Community moderation permissions and actions
def test_community_moderation_enforces_xp_access_and_actions(api_client):
    post_owner_token, _ = _create_user(api_client)
    low_xp_user_token, _ = _create_user(api_client)
    moderator_token, _ = _create_user(api_client)

    create_res = api_client.post(
        f"{API_BASE}/community/posts",
        json={"title": f"TEST_MOD_{uuid.uuid4().hex[:8]}", "content": "moderation target", "category": "help"},
        headers=_auth_headers(post_owner_token),
    )
    assert create_res.status_code == 200
    post = create_res.json()

    forbidden_mod = api_client.post(
        f"{API_BASE}/community/posts/{post['id']}/moderate",
        json={"action": "hide", "note": "non-mod attempt"},
        headers=_auth_headers(low_xp_user_token),
    )
    assert forbidden_mod.status_code == 403

    moderator_xp = _earn_moderator_xp(api_client, moderator_token)
    assert moderator_xp >= 250

    hide_res = api_client.post(
        f"{API_BASE}/community/posts/{post['id']}/moderate",
        json={"action": "hide", "note": "mod hide"},
        headers=_auth_headers(moderator_token),
    )
    assert hide_res.status_code == 200
    assert hide_res.json()["status"] == "hidden"

    restore_res = api_client.post(
        f"{API_BASE}/community/posts/{post['id']}/moderate",
        json={"action": "restore", "note": "mod restore"},
        headers=_auth_headers(moderator_token),
    )
    assert restore_res.status_code == 200
    assert restore_res.json()["status"] == "visible"

    remove_res = api_client.post(
        f"{API_BASE}/community/posts/{post['id']}/moderate",
        json={"action": "remove", "note": "mod remove"},
        headers=_auth_headers(moderator_token),
    )
    assert remove_res.status_code == 200
    assert remove_res.json()["status"] == "removed"


# Community create flow safety filter for harmful terms
def test_community_create_blocks_harmful_terms(api_client):
    token, _ = _create_user(api_client)
    blocked = api_client.post(
        f"{API_BASE}/community/posts",
        json={"title": "Please kill yourself", "content": "This contains harmful language", "category": "general"},
        headers=_auth_headers(token),
    )
    assert blocked.status_code == 400
    detail = blocked.json().get("detail", "")
    assert "blocked by safety filter" in detail.lower()


# Core regression: auth, dashboard, lesson completion, offline sync/download, tutor, profile
def test_core_regression_auth_dashboard_learning_offline_tutor_profile(api_client):
    token, user = _create_user(api_client, language="en")

    login = api_client.post(f"{API_BASE}/auth/login", json={"phone": user["phone"], "password": "Test@12345"})
    assert login.status_code == 200
    assert login.json()["user"]["id"] == user["id"]

    dashboard = api_client.get(f"{API_BASE}/dashboard", headers=_auth_headers(token))
    assert dashboard.status_code == 200
    assert isinstance(dashboard.json().get("missions"), list)

    courses = _fetch_courses(api_client, "zu")
    target_course = next((course for course in courses if len(course.get("lessons", [])) >= 2), courses[0])
    lesson_a = target_course["lessons"][0]["id"]
    lesson_b = target_course["lessons"][1]["id"] if len(target_course["lessons"]) > 1 else lesson_a

    complete = api_client.post(
        f"{API_BASE}/lessons/complete",
        json={"course_id": target_course["id"], "lesson_id": lesson_a, "answer": "help family learn"},
        headers=_auth_headers(token),
    )
    assert complete.status_code == 200
    assert f"{target_course['id']}:{lesson_a}" in complete.json()["completed_lessons"]

    download = api_client.post(f"{API_BASE}/offline/download/{target_course['id']}", params={"language": "zu"})
    assert download.status_code == 200
    assert isinstance(download.json().get("lessons"), list)

    sync = api_client.post(
        f"{API_BASE}/offline/sync",
        json={"completions": [{"course_id": target_course["id"], "lesson_id": lesson_b, "answer": "Dim age As Integer"}]},
        headers=_auth_headers(token),
    )
    assert sync.status_code == 200
    assert isinstance(sync.json().get("synced_count"), int)

    tutor = api_client.post(
        f"{API_BASE}/tutor/chat",
        json={"message": "What is coding?", "language": "en"},
        headers=_auth_headers(token),
    )
    assert tutor.status_code == 200
    assert isinstance(tutor.json().get("answer"), str) and len(tutor.json().get("answer")) > 5

    profile = api_client.get(f"{API_BASE}/profile", headers=_auth_headers(token))
    assert profile.status_code == 200
    assert profile.json()["user"]["id"] == user["id"]
