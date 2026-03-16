"""Localization regression tests for language options, dashboard copy, and tutor greetings."""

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

EXPECTED_LANGUAGE_LABELS = {
    "en": "English",
    "zu": "isiZulu",
    "xh": "isiXhosa",
    "st": "Sesotho",
    "tn": "Setswana",
    "af": "Afrikaans",
    "nso": "Sepedi",
    "ss": "siSwati",
    "ts": "Xitsonga",
    "ve": "Tshivenda",
    "nr": "isiNdebele",
}

EXPECTED_WELCOME = {
    "en": "Welcome back, {name}!",
    "zu": "Siyakwamukela futhi, {name}!",
    "xh": "Wamkelekile kwakhona, {name}!",
    "st": "Rea o amohela hape, {name}!",
    "tn": "Re go amogela gape, {name}!",
    "af": "Welkom terug, {name}!",
    "nso": "Rea go amogela gape, {name}!",
    "ss": "Wemukelekile futsi, {name}!",
    "ts": "Wa amukeriwa nakambe, {name}!",
    "ve": "Ro u amukela hafhu, {name}!",
    "nr": "Siyakwamukela godu, {name}!",
}

EXPECTED_MISSION_TITLE = {
    "en": "Read one HTML lesson",
    "zu": "Funda isifundo esisodwa se-HTML",
    "xh": "Funda isifundo esinye se-HTML",
    "st": "Bala thuto e le nngwe ya HTML",
    "tn": "Bala thuto e le nngwe ya HTML",
    "af": "Lees een HTML-les",
    "nso": "Bala thuto e tee ya HTML",
    "ss": "Funda sifundvo sinye se-HTML",
    "ts": "Hlaya dyondzo yin'we ya HTML",
    "ve": "Vhalani ngudo nthihi ya HTML",
    "nr": "Funda isifundo sinye se-HTML",
}

EXPECTED_TUTOR_GREETING = {
    "en": "Hello Mama!",
    "zu": "Sawubona Mama!",
    "xh": "Molo Mama!",
    "st": "Lumela Mama!",
    "tn": "Dumela Mama!",
    "af": "Hallo Mama!",
    "nso": "Thobela Mama!",
    "ss": "Sawubona Mama!",
    "ts": "Avuxeni Mama!",
    "ve": "Ndaa Mama!",
    "nr": "Lotjhani Mama!",
}


@pytest.fixture(scope="session")
def api_client():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


def _signup_for_language(api_client, language_code):
    unique = f"{int(time.time()) % 1000000}{uuid.uuid4().hex[:4]}"
    phone_seed = int(time.time() * 1_000_000) + int(uuid.uuid4().hex[:8], 16)
    phone = f"0{phone_seed % 1_000_000_000:09d}"
    name = f"TEST_{language_code}_{unique}"
    payload = {
        "name": name,
        "phone": phone,
        "password": "Test@12345",
        "language": language_code,
    }
    response = api_client.post(f"{API_BASE}/auth/signup", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["language"] == language_code
    assert data["user"]["name"] == name
    return name, data["token"]


def _auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


def test_languages_endpoint_has_all_11_sa_languages(api_client):
    response = api_client.get(f"{API_BASE}/languages")
    assert response.status_code == 200
    languages = response.json()
    assert len(languages) == 11

    code_to_label = {item["code"]: item["label"] for item in languages}
    assert code_to_label == EXPECTED_LANGUAGE_LABELS


def test_dashboard_localizes_welcome_and_mission_titles_by_user_language(api_client):
    for code in EXPECTED_LANGUAGE_LABELS:
        name, token = _signup_for_language(api_client, code)
        dashboard_response = api_client.get(f"{API_BASE}/dashboard", headers=_auth_headers(token))
        assert dashboard_response.status_code == 200
        dashboard = dashboard_response.json()

        assert dashboard["welcome_message"] == EXPECTED_WELCOME[code].format(name=name)
        assert isinstance(dashboard["missions"], list) and len(dashboard["missions"]) >= 1
        assert dashboard["missions"][0]["title"] == EXPECTED_MISSION_TITLE[code]


def test_tutor_returns_language_specific_greeting(api_client):
    for code in EXPECTED_LANGUAGE_LABELS:
        _, token = _signup_for_language(api_client, code)
        response = api_client.post(
            f"{API_BASE}/tutor/chat",
            json={"message": "Hello", "language": code},
            headers=_auth_headers(token),
        )
        assert response.status_code == 200
        payload = response.json()
        answer = payload["answer"]
        assert isinstance(answer, str) and len(answer) > 10
        assert payload.get("mode") in ["llm", "fallback"]
        if payload.get("mode") == "fallback":
            assert answer.startswith(EXPECTED_TUTOR_GREETING[code])
