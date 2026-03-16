"""Regression tests for enhancement APIs: auth, language, tutor history, community filters, certificate, and offline sync."""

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


# Shared HTTP session fixture
@pytest.fixture(scope="session")
def api_client():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


def _unique_phone() -> str:
    suffix = (int(time.time() * 1_000_000) + int(uuid.uuid4().hex[:8], 16)) % 10_000_000
    return f"082{suffix:07d}"


# Auth/bootstrap fixture for protected endpoint testing
@pytest.fixture(scope="function")
def auth_context(api_client):
    phone = _unique_phone()
    password = "Test@12345"
    name = f"TEST_Enh_{uuid.uuid4().hex[:6]}"
    signup_payload = {
        "name": name,
        "phone": phone,
        "password": password,
        "language": "en",
    }
    signup_response = api_client.post(f"{API_BASE}/auth/signup", json=signup_payload)
    assert signup_response.status_code == 200
    signup_data = signup_response.json()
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


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


# Authentication regression
def test_auth_login_still_works(api_client, auth_context):
    response = api_client.post(
        f"{API_BASE}/auth/login",
        json={"phone": auth_context["phone"], "password": auth_context["password"]},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["id"] == auth_context["user_id"]
    assert data["user"]["phone"] == auth_context["phone"]
    assert data["message"] == "Login successful"


# Profile language update + persistence
def test_profile_language_patch_persists(api_client, auth_context):
    token = auth_context["token"]
    patch_response = api_client.patch(
        f"{API_BASE}/profile/language",
        json={"language": "zu"},
        headers=_auth_headers(token),
    )
    assert patch_response.status_code == 200
    patched = patch_response.json()
    assert patched["user"]["language"] == "zu"

    profile_response = api_client.get(f"{API_BASE}/profile", headers=_auth_headers(token))
    assert profile_response.status_code == 200
    profile = profile_response.json()
    assert profile["user"]["language"] == "zu"


# Tutor chat/history regression with persisted messages
def test_tutor_chat_and_history_persists_messages(api_client, auth_context):
    token = auth_context["token"]
    prompt = f"What is coding? TEST_{uuid.uuid4().hex[:5]}"
    chat_response = api_client.post(
        f"{API_BASE}/tutor/chat",
        json={"message": prompt, "language": "en"},
        headers=_auth_headers(token),
    )
    assert chat_response.status_code == 200
    chat_data = chat_response.json()
    assert isinstance(chat_data["answer"], str) and len(chat_data["answer"]) > 5
    assert chat_data["mode"] in ["llm", "fallback"]

    history_response = api_client.get(f"{API_BASE}/tutor/history", headers=_auth_headers(token))
    assert history_response.status_code == 200
    history = history_response.json()
    assert isinstance(history, list) and len(history) >= 2
    assert history[-2]["role"] == "user"
    assert history[-2]["text"] == prompt
    assert history[-1]["role"] == "assistant"
    assert isinstance(history[-1]["text"], str) and len(history[-1]["text"]) > 5


# Community create + category filter + search regression
def test_community_category_filter_and_search(api_client, auth_context):
    token = auth_context["token"]
    title = f"TEST_COMMUNITY_{uuid.uuid4().hex[:8]}"
    content = "Need help with my project loops and functions"
    create_response = api_client.post(
        f"{API_BASE}/community/posts",
        json={"title": title, "content": content, "category": "question"},
        headers=_auth_headers(token),
    )
    assert create_response.status_code == 200
    created_post = create_response.json()
    assert created_post["title"] == title
    assert created_post["category"] == "question"

    category_list_response = api_client.get(
        f"{API_BASE}/community/posts",
        params={"category": "question", "search": ""},
    )
    assert category_list_response.status_code == 200
    category_posts = category_list_response.json()
    assert any(post["id"] == created_post["id"] for post in category_posts)

    search_response = api_client.get(
        f"{API_BASE}/community/posts",
        params={"category": "all", "search": title},
    )
    assert search_response.status_code == 200
    search_posts = search_response.json()
    assert any(post["id"] == created_post["id"] for post in search_posts)


# Lesson completion + offline sync regression
def test_lesson_completion_and_offline_sync(api_client, auth_context):
    token = auth_context["token"]
    courses_response = api_client.get(f"{API_BASE}/courses")
    assert courses_response.status_code == 200
    courses = courses_response.json()
    assert isinstance(courses, list) and len(courses) >= 1

    target = next((course for course in courses if len(course.get("lessons", [])) >= 2), courses[0])
    first_lesson = target["lessons"][0]["id"]
    second_lesson = target["lessons"][1]["id"] if len(target["lessons"]) > 1 else first_lesson

    completion_response = api_client.post(
        f"{API_BASE}/lessons/complete",
        json={"course_id": target["id"], "lesson_id": first_lesson, "answer": "help family learn"},
        headers=_auth_headers(token),
    )
    assert completion_response.status_code == 200
    completion_data = completion_response.json()
    first_key = f"{target['id']}:{first_lesson}"
    assert first_key in completion_data["completed_lessons"]
    assert completion_data["xp"] >= 20

    sync_response = api_client.post(
        f"{API_BASE}/offline/sync",
        json={"completions": [{"course_id": target["id"], "lesson_id": second_lesson, "answer": "Dim value As Integer"}]},
        headers=_auth_headers(token),
    )
    assert sync_response.status_code == 200
    sync_data = sync_response.json()
    assert isinstance(sync_data["synced_count"], int)
    assert sync_data["xp"] >= completion_data["xp"]


# Certificate generation regression
def test_certificate_endpoint_returns_expected_shape(api_client, auth_context):
    token = auth_context["token"]
    certificate_response = api_client.get(f"{API_BASE}/achievements/certificate", headers=_auth_headers(token))
    assert certificate_response.status_code == 200
    cert = certificate_response.json()
    assert cert["title"] == "KodeMamas Learning Certificate"
    assert cert["learner_name"] == auth_context["name"]
    assert isinstance(cert["xp"], int)
    assert isinstance(cert["completed_lessons"], int)
    assert isinstance(cert["completed_courses"], int)
