"""Iteration 9 regression: auth bootstrap race, dashboard state sync, and moderation consistency."""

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


@pytest.fixture(scope="session")
def api_client():
    """Shared API client."""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


def _headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _create_user(api_client, language: str = "en"):
    # Auth module: signup/login setup for regression scenarios
    seed = (int(time.time() * 1_000_000) + int(uuid.uuid4().hex[:8], 16)) % 1_000_000_000
    phone = f"0{seed:09d}"
    password = "Test@12345"
    payload = {
        "name": f"TEST_ITER9_{uuid.uuid4().hex[:8]}",
        "phone": phone,
        "password": password,
        "language": language,
    }
    signup = api_client.post(f"{API_BASE}/auth/signup", json=payload)
    assert signup.status_code == 200
    signup_data = signup.json()
    assert signup_data["user"]["phone"] == phone
    assert isinstance(signup_data.get("token"), str)

    login = api_client.post(f"{API_BASE}/auth/login", json={"phone": phone, "password": password})
    assert login.status_code == 200
    login_data = login.json()
    assert login_data["user"]["phone"] == phone
    assert isinstance(login_data.get("token"), str)
    return login_data["token"], login_data["user"]


def _fetch_profile(api_client, token: str) -> dict:
    profile = api_client.get(f"{API_BASE}/profile", headers=_headers(token))
    assert profile.status_code == 200
    profile_data = profile.json()
    assert "user" in profile_data
    return profile_data["user"]


def _fetch_dashboard(api_client, token: str) -> dict:
    dashboard = api_client.get(f"{API_BASE}/dashboard", headers=_headers(token))
    assert dashboard.status_code == 200
    dashboard_data = dashboard.json()
    assert "xp" in dashboard_data
    return dashboard_data


def _earn_xp_to_threshold(api_client, token: str, target_xp: int = 250):
    # Learning/progress module: complete lessons until moderator threshold is reached
    courses_response = api_client.get(f"{API_BASE}/courses", params={"language": "en"})
    assert courses_response.status_code == 200
    courses = courses_response.json()
    assert isinstance(courses, list) and len(courses) > 0

    answer = "help family work learn network server request response Dim MsgBox If Then Else End If color font-size const alert"
    for course in courses:
        for lesson in course.get("lessons", []):
            completion = api_client.post(
                f"{API_BASE}/lessons/complete",
                json={"course_id": course["id"], "lesson_id": lesson["id"], "answer": answer},
                headers=_headers(token),
            )
            assert completion.status_code == 200
            profile = _fetch_profile(api_client, token)
            if int(profile.get("xp", 0)) >= target_xp:
                return profile
    return _fetch_profile(api_client, token)


def test_auth_signup_login_and_repeated_protected_requests_stable(api_client):
    # Auth stability module: repeated protected calls should not intermittently return 401 with valid token
    token, _ = _create_user(api_client)
    statuses = []

    for _ in range(10):
        response = api_client.get(f"{API_BASE}/profile", headers=_headers(token))
        statuses.append(response.status_code)
        assert response.status_code == 200
        body = response.json()
        assert isinstance(body.get("user", {}).get("id"), str)

    assert statuses.count(401) == 0


def test_dashboard_state_matches_profile_after_login_and_reload_like_calls(api_client):
    # Dashboard consistency module: profile/dashboard values should remain aligned across repeated reads
    token, _ = _create_user(api_client)

    for _ in range(4):
        profile = _fetch_profile(api_client, token)
        dashboard = _fetch_dashboard(api_client, token)
        assert dashboard["xp"] == profile["xp"]
        assert dashboard["level"] == profile["level"]
        assert dashboard["streak"] == profile["streak"]


def test_lesson_completion_persists_to_profile_and_dashboard(api_client):
    # Learning persistence module: completion response should match subsequent profile/dashboard state
    token, _ = _create_user(api_client)

    courses = api_client.get(f"{API_BASE}/courses", params={"language": "en"})
    assert courses.status_code == 200
    courses_data = courses.json()
    assert len(courses_data) > 0 and len(courses_data[0].get("lessons", [])) > 0

    course_id = courses_data[0]["id"]
    lesson_id = courses_data[0]["lessons"][0]["id"]
    lesson_key = f"{course_id}:{lesson_id}"

    completion = api_client.post(
        f"{API_BASE}/lessons/complete",
        json={"course_id": course_id, "lesson_id": lesson_id, "answer": "help family work"},
        headers=_headers(token),
    )
    assert completion.status_code == 200
    completion_data = completion.json()
    assert lesson_key in completion_data["completed_lessons"]

    profile = _fetch_profile(api_client, token)
    dashboard = _fetch_dashboard(api_client, token)
    assert lesson_key in profile["completed_lessons"]
    assert profile["xp"] == completion_data["xp"]
    assert dashboard["xp"] == completion_data["xp"]


def test_moderation_endpoints_consistent_before_and_after_threshold(api_client):
    # Moderation module: direct access should deny below threshold and work after XP threshold
    token, _ = _create_user(api_client)

    denied_analytics = api_client.get(f"{API_BASE}/community/moderation/analytics", headers=_headers(token))
    denied_posts = api_client.get(
        f"{API_BASE}/community/moderation/posts",
        params={"status_filter": "all", "category": "all", "search": ""},
        headers=_headers(token),
    )
    assert denied_analytics.status_code == 403
    assert denied_posts.status_code == 403

    profile = _earn_xp_to_threshold(api_client, token, target_xp=250)
    assert int(profile.get("xp", 0)) >= 250

    allowed_analytics = api_client.get(f"{API_BASE}/community/moderation/analytics", headers=_headers(token))
    allowed_posts = api_client.get(
        f"{API_BASE}/community/moderation/posts",
        params={"status_filter": "all", "category": "all", "search": ""},
        headers=_headers(token),
    )
    assert allowed_analytics.status_code == 200
    assert isinstance(allowed_analytics.json().get("daily_trend"), list)
    assert allowed_posts.status_code == 200
    assert isinstance(allowed_posts.json(), list)


def test_regression_smoke_for_localization_vb_and_community(api_client):
    # Regression smoke module: localization, detailed lessons, VB validator path, and community moderation flow
    token, _ = _create_user(api_client, language="zu")

    localized_courses = api_client.get(f"{API_BASE}/courses", params={"language": "zu"})
    assert localized_courses.status_code == 200
    localized_courses_data = localized_courses.json()
    assert len(localized_courses_data) > 0
    first_lesson = localized_courses_data[0]["lessons"][0]
    assert isinstance(first_lesson.get("steps"), list) and len(first_lesson["steps"]) > 0
    assert isinstance(first_lesson.get("worksheet_text"), str) and len(first_lesson["worksheet_text"]) > 10
    assert isinstance(first_lesson.get("quiz_question"), str) and len(first_lesson["quiz_question"]) > 5

    playground_languages = api_client.get(f"{API_BASE}/playground/languages")
    assert playground_languages.status_code == 200
    languages_payload = playground_languages.json()
    assert any(item.get("id") == "visual-basic" for item in languages_payload)

    created_post = api_client.post(
        f"{API_BASE}/community/posts",
        json={
            "title": f"TEST_ITER9_COMM_{uuid.uuid4().hex[:7]}",
            "content": "Iteration 9 regression community post",
            "category": "general",
        },
        headers=_headers(token),
    )
    assert created_post.status_code == 200
    created_payload = created_post.json()
    assert created_payload["status"] in ["visible", "hidden"]

    visible_feed = api_client.get(f"{API_BASE}/community/posts", params={"category": "all", "search": ""})
    assert visible_feed.status_code == 200
    assert isinstance(visible_feed.json(), list)
