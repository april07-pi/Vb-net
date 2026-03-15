"""Regression tests for KodeMamas auth, dashboard, learning, tutor, community, offline, and profile APIs."""

import os
import time
import uuid
from pathlib import Path

import pytest
import requests
from dotenv import load_dotenv


load_dotenv("/app/frontend/.env")
BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")

if not BASE_URL:
    raise RuntimeError("REACT_APP_BACKEND_URL is required for API tests")

BASE_URL = BASE_URL.rstrip("/")
API_BASE = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def api_client():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


@pytest.fixture(scope="session")
def auth_context(api_client):
    unique = str(int(time.time()))[-6:] + uuid.uuid4().hex[:4]
    phone = f"082{unique}"
    password = "Test@12345"
    name = f"TEST_Mama_{unique}"

    signup_payload = {
        "name": name,
        "phone": phone,
        "password": password,
        "language": "en",
    }
    signup_res = api_client.post(f"{API_BASE}/auth/signup", json=signup_payload)
    assert signup_res.status_code == 200
    signup_data = signup_res.json()
    assert signup_data["user"]["phone"] == phone
    assert signup_data["user"]["name"] == name
    assert isinstance(signup_data["token"], str) and len(signup_data["token"]) > 10

    return {
        "phone": phone,
        "password": password,
        "name": name,
        "token": signup_data["token"],
        "user_id": signup_data["user"]["id"],
    }


def auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


def test_root_and_languages(api_client):
    root_res = api_client.get(f"{API_BASE}/")
    assert root_res.status_code == 200
    root_data = root_res.json()
    assert "KodeMamas API is running" in root_data["message"]

    lang_res = api_client.get(f"{API_BASE}/languages")
    assert lang_res.status_code == 200
    lang_data = lang_res.json()
    assert isinstance(lang_data, list) and len(lang_data) >= 11
    assert any(item["code"] == "zu" for item in lang_data)

    playground_lang_res = api_client.get(f"{API_BASE}/playground/languages")
    assert playground_lang_res.status_code == 200
    playground_lang_data = playground_lang_res.json()
    assert isinstance(playground_lang_data, list) and len(playground_lang_data) >= 4
    assert any(item["id"] == "visual-basic" for item in playground_lang_data)


def test_signup_duplicate_rejected(api_client, auth_context):
    duplicate_payload = {
        "name": "TEST_Duplicate",
        "phone": auth_context["phone"],
        "password": "Another@123",
        "language": "en",
    }
    response = api_client.post(f"{API_BASE}/auth/signup", json=duplicate_payload)
    assert response.status_code == 400
    data = response.json()
    assert "already registered" in data["detail"].lower()


def test_login_success(api_client, auth_context):
    response = api_client.post(
        f"{API_BASE}/auth/login",
        json={"phone": auth_context["phone"], "password": auth_context["password"]},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["phone"] == auth_context["phone"]
    assert data["message"] == "Login successful"
    assert isinstance(data["token"], str) and len(data["token"]) > 10


def test_protected_endpoint_requires_valid_jwt(api_client):
    no_token_res = api_client.get(f"{API_BASE}/dashboard")
    assert no_token_res.status_code == 401

    invalid_token_res = api_client.get(
        f"{API_BASE}/dashboard",
        headers={"Authorization": "Bearer invalid.token.value"},
    )
    assert invalid_token_res.status_code == 401


def test_dashboard_courses_lesson_and_completion_flow(api_client, auth_context):
    token = auth_context["token"]

    dashboard_res = api_client.get(f"{API_BASE}/dashboard", headers=auth_headers(token))
    assert dashboard_res.status_code == 200
    dashboard_data = dashboard_res.json()
    assert "xp" in dashboard_data and isinstance(dashboard_data["xp"], int)
    assert "missions" in dashboard_data and isinstance(dashboard_data["missions"], list)

    courses_res = api_client.get(f"{API_BASE}/courses")
    assert courses_res.status_code == 200
    courses = courses_res.json()
    assert isinstance(courses, list) and len(courses) >= 1
    first_course = courses[0]
    assert "id" in first_course and len(first_course["lessons"]) >= 1

    course_res = api_client.get(f"{API_BASE}/courses/{first_course['id']}")
    assert course_res.status_code == 200
    course_data = course_res.json()
    assert course_data["id"] == first_course["id"]

    first_lesson = first_course["lessons"][0]
    lesson_res = api_client.get(f"{API_BASE}/lessons/{first_course['id']}/{first_lesson['id']}")
    assert lesson_res.status_code == 200
    lesson_data = lesson_res.json()
    assert lesson_data["id"] == first_lesson["id"]
    assert isinstance(lesson_data["explanation"], str) and len(lesson_data["explanation"]) > 10

    complete_payload = {
        "course_id": first_course["id"],
        "lesson_id": first_lesson["id"],
        "answer": "This answer includes help and family and learning terms",
    }
    complete_res = api_client.post(
        f"{API_BASE}/lessons/complete",
        json=complete_payload,
        headers=auth_headers(token),
    )
    assert complete_res.status_code == 200
    complete_data = complete_res.json()
    assert isinstance(complete_data["xp"], int) and complete_data["xp"] >= 20
    lesson_key = f"{first_course['id']}:{first_lesson['id']}"
    assert lesson_key in complete_data["completed_lessons"]

    profile_res = api_client.get(f"{API_BASE}/profile", headers=auth_headers(token))
    assert profile_res.status_code == 200
    profile_data = profile_res.json()
    assert profile_data["user"]["id"] == auth_context["user_id"]
    assert lesson_key in profile_data["user"]["completed_lessons"]
    assert profile_data["user"]["xp"] >= complete_data["xp"]


def test_tutor_chat_and_community_flow(api_client, auth_context):
    token = auth_context["token"]

    tutor_res = api_client.post(
        f"{API_BASE}/tutor/chat",
        json={"message": "What is coding?", "language": "en"},
        headers=auth_headers(token),
    )
    assert tutor_res.status_code == 200
    tutor_data = tutor_res.json()
    assert isinstance(tutor_data["answer"], str) and "coding" in tutor_data["answer"].lower()

    post_title = f"TEST_Community_{uuid.uuid4().hex[:8]}"
    post_content = "I completed my first lesson and need help with HTML tags."
    create_post_res = api_client.post(
        f"{API_BASE}/community/posts",
        json={"title": post_title, "content": post_content},
        headers=auth_headers(token),
    )
    assert create_post_res.status_code == 200
    created_post = create_post_res.json()
    assert created_post["title"] == post_title
    assert created_post["content"] == post_content
    assert created_post["user_id"] == auth_context["user_id"]

    list_posts_res = api_client.get(f"{API_BASE}/community/posts")
    assert list_posts_res.status_code == 200
    posts = list_posts_res.json()
    assert any(post["id"] == created_post["id"] for post in posts)


def test_offline_download_and_sync(api_client, auth_context):
    token = auth_context["token"]

    courses_res = api_client.get(f"{API_BASE}/courses")
    assert courses_res.status_code == 200
    courses = courses_res.json()

    target_course = next((course for course in courses if len(course["lessons"]) >= 2), courses[0])
    download_res = api_client.post(f"{API_BASE}/offline/download/{target_course['id']}")
    assert download_res.status_code == 200
    pack = download_res.json()
    assert pack["course_id"] == target_course["id"]
    assert isinstance(pack["lessons"], list) and len(pack["lessons"]) >= 1

    completion = {
        "course_id": target_course["id"],
        "lesson_id": target_course["lessons"][1]["id"] if len(target_course["lessons"]) > 1 else target_course["lessons"][0]["id"],
        "answer": "I used Dim and MsgBox correctly",
    }
    sync_res = api_client.post(
        f"{API_BASE}/offline/sync",
        json={"completions": [completion]},
        headers=auth_headers(token),
    )
    assert sync_res.status_code == 200
    sync_data = sync_res.json()
    assert isinstance(sync_data["synced_count"], int)
    assert isinstance(sync_data["xp"], int) and sync_data["xp"] >= 0
    assert isinstance(sync_data["streak"], int)
