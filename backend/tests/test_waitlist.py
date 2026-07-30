"""Backend tests for GPS5.5 OS waitlist API."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")


@pytest.fixture(scope="module")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def test_api_root(api):
    r = api.get(f"{BASE_URL}/api/")
    assert r.status_code == 200
    data = r.json()
    assert "message" in data
    assert "online" in data["message"].lower() or "gps" in data["message"].lower()


def test_waitlist_count_returns_int(api):
    r = api.get(f"{BASE_URL}/api/waitlist/count")
    assert r.status_code == 200
    data = r.json()
    assert "count" in data
    assert isinstance(data["count"], int)


def test_waitlist_signup_and_duplicate_and_count_increment(api):
    # count before
    before = api.get(f"{BASE_URL}/api/waitlist/count").json()["count"]

    email = f"test_{uuid.uuid4().hex[:10]}@example.com"
    payload = {"email": email, "name": "Test User", "business": "Test Biz"}

    r = api.post(f"{BASE_URL}/api/waitlist", json=payload)
    assert r.status_code == 200, r.text
    data = r.json()
    for key in ["id", "email", "name", "business", "created_at"]:
        assert key in data
    assert data["email"] == email
    assert data["name"] == "Test User"
    assert data["business"] == "Test Biz"

    # count increments
    after = api.get(f"{BASE_URL}/api/waitlist/count").json()["count"]
    assert after == before + 1

    # duplicate -> 409
    r2 = api.post(f"{BASE_URL}/api/waitlist", json=payload)
    assert r2.status_code == 409
    assert "lista de espera" in r2.json().get("detail", "").lower()


def test_status_get_returns_list(api):
    r = api.get(f"{BASE_URL}/api/status")
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_status_post_and_persist(api):
    name = f"TEST_{uuid.uuid4().hex[:8]}"
    r = api.post(f"{BASE_URL}/api/status", json={"client_name": name})
    assert r.status_code == 200, r.text
    data = r.json()
    for key in ["id", "client_name", "timestamp"]:
        assert key in data
    assert data["client_name"] == name
    # Verify persistence
    r2 = api.get(f"{BASE_URL}/api/status")
    assert r2.status_code == 200
    assert any(item.get("client_name") == name for item in r2.json())


def test_waitlist_invalid_email(api):
    r = api.post(f"{BASE_URL}/api/waitlist", json={"email": "notanemail"})
    assert r.status_code == 422


def test_waitlist_email_normalized_lowercase(api):
    email_upper = f"TEST_{uuid.uuid4().hex[:8]}@Example.COM"
    r = api.post(f"{BASE_URL}/api/waitlist", json={"email": email_upper})
    assert r.status_code == 200
    assert r.json()["email"] == email_upper.lower()
