"""RecensPeople backend integration tests"""
import os
import uuid
import time
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://skill-verify-35.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"

ADMIN_USER = "AdminDanieleRecens"
ADMIN_PASS = "Solorecens.10!"

# Frontend env path doesn't exist in backend, fallback hardcoded above

session = requests.Session()
session.headers.update({"Content-Type": "application/json"})


@pytest.fixture(scope="session")
def admin_token():
    r = session.post(f"{API}/auth/login", json={"email": ADMIN_USER, "password": ADMIN_PASS})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["user"]["role"] == "admin"
    return data["token"]


@pytest.fixture(scope="session")
def user_a():
    """Register a fresh test user A."""
    suffix = uuid.uuid4().hex[:8]
    payload = {
        "email": f"TEST_userA_{suffix}@example.com",
        "password": "Password123!",
        "full_name": "Test User A",
        "username": f"TEST_userA_{suffix}",
        "birth_date": "1995-05-15",
        "document_image": "data:image/png;base64,iVBORw0KGgoAAAA",
        "selfie_image": "data:image/png;base64,iVBORw0KGgoAAAA",
        "accepted_rules": True,
        "accepted_privacy": True,
    }
    r = session.post(f"{API}/auth/register", json=payload)
    assert r.status_code == 200, r.text
    d = r.json()
    return {"token": d["token"], "id": d["user"]["id"], "username": payload["username"], "email": payload["email"], "password": payload["password"]}


@pytest.fixture(scope="session")
def user_b():
    suffix = uuid.uuid4().hex[:8]
    payload = {
        "email": f"TEST_userB_{suffix}@example.com",
        "password": "Password123!",
        "full_name": "Test User B",
        "username": f"TEST_userB_{suffix}",
        "birth_date": "1990-01-01",
        "document_image": "data:image/png;base64,iVBORw0KGgoAAAA",
        "selfie_image": "data:image/png;base64,iVBORw0KGgoAAAA",
        "accepted_rules": True,
        "accepted_privacy": True,
    }
    r = session.post(f"{API}/auth/register", json=payload)
    assert r.status_code == 200, r.text
    d = r.json()
    return {"token": d["token"], "id": d["user"]["id"], "username": payload["username"]}


# ---------- Auth ----------
class TestAuth:
    def test_register_rejects_underage(self):
        r = session.post(f"{API}/auth/register", json={
            "email": f"TEST_minor_{uuid.uuid4().hex[:6]}@example.com", "password": "Password123!",
            "full_name": "Minor", "username": f"TEST_minor_{uuid.uuid4().hex[:6]}",
            "birth_date": "2015-01-01",
            "document_image": "x", "selfie_image": "x",
            "accepted_rules": True, "accepted_privacy": True,
        })
        assert r.status_code == 400
        assert "maggiorenne" in r.json()["detail"].lower()

    def test_register_rejects_no_rules(self):
        r = session.post(f"{API}/auth/register", json={
            "email": f"TEST_nr_{uuid.uuid4().hex[:6]}@example.com", "password": "Password123!",
            "full_name": "X", "username": f"TEST_nr_{uuid.uuid4().hex[:6]}",
            "birth_date": "1990-01-01", "document_image": "x", "selfie_image": "x",
            "accepted_rules": False, "accepted_privacy": True,
        })
        assert r.status_code == 400

    def test_admin_login(self, admin_token):
        assert admin_token

    def test_login_invalid(self):
        r = session.post(f"{API}/auth/login", json={"email": ADMIN_USER, "password": "wrong"})
        assert r.status_code == 401

    def test_me_requires_token(self):
        r = session.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_me_with_token(self, user_a):
        r = session.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {user_a['token']}"})
        assert r.status_code == 200
        assert r.json()["id"] == user_a["id"]

    def test_user_login_by_email(self, user_a):
        r = session.post(f"{API}/auth/login", json={"email": user_a["email"], "password": user_a["password"]})
        assert r.status_code == 200

    def test_user_login_by_username(self, user_a):
        r = session.post(f"{API}/auth/login", json={"email": user_a["username"], "password": user_a["password"]})
        assert r.status_code == 200


# ---------- Skills/Users ----------
class TestUsers:
    def test_skills_60(self):
        r = session.get(f"{API}/skills")
        assert r.status_code == 200
        assert len(r.json()["skills"]) == 60

    def test_list_users(self, user_a):
        r = session.get(f"{API}/users")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_get_user_by_id(self, user_a):
        r = session.get(f"{API}/users/{user_a['id']}")
        assert r.status_code == 200
        assert r.json()["id"] == user_a["id"]

    def test_get_user_404(self):
        r = session.get(f"{API}/users/nonexistent-id")
        assert r.status_code == 404

    def test_update_profile(self, user_a):
        r = session.put(f"{API}/users/me",
                        headers={"Authorization": f"Bearer {user_a['token']}"},
                        json={"bio": "Test bio", "public_skills": ["Carisma", "Onestà", "InvalidSkill"]})
        assert r.status_code == 200
        d = r.json()
        assert d["bio"] == "Test bio"
        assert "InvalidSkill" not in d["public_skills"]
        assert "Carisma" in d["public_skills"]

        # Verify persisted
        r2 = session.get(f"{API}/users/{user_a['id']}")
        assert r2.json()["bio"] == "Test bio"


# ---------- Reviews ----------
class TestReviews:
    def test_cant_review_self(self, user_a):
        r = session.post(f"{API}/reviews",
                         headers={"Authorization": f"Bearer {user_a['token']}"},
                         json={"target_user_id": user_a["id"], "skill_ratings": {"Carisma": 5}, "comment": "ok"})
        assert r.status_code == 400

    def test_create_clean_review(self, user_a, user_b):
        r = session.post(f"{API}/reviews",
                         headers={"Authorization": f"Bearer {user_a['token']}"},
                         json={"target_user_id": user_b["id"],
                               "skill_ratings": {"Carisma": 5, "Puntualità": 4},
                               "comment": "Persona puntuale, professionale e molto disponibile."})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["moderation_status"] in ("approved", "pending")
        # If approved, rating must update
        if d["moderation_status"] == "approved":
            time.sleep(1)
            ru = session.get(f"{API}/users/{user_b['id']}").json()
            assert ru["reviews_count"] >= 1
            assert ru["average_rating"] > 0

    def test_create_abusive_review(self, user_a, user_b):
        r = session.post(f"{API}/reviews",
                         headers={"Authorization": f"Bearer {user_a['token']}"},
                         json={"target_user_id": user_b["id"],
                               "skill_ratings": {"Onestà": 1},
                               "comment": "Sei un stupido idiota di merda, ti odio bastardo."})
        assert r.status_code == 200
        # Should NOT be approved
        assert r.json()["moderation_status"] in ("rejected", "pending")

    def test_get_reviews_for_user(self, user_b):
        r = session.get(f"{API}/reviews/user/{user_b['id']}")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_feed(self):
        r = session.get(f"{API}/feed")
        assert r.status_code == 200
        assert isinstance(r.json(), list)


# ---------- Admin ----------
class TestAdmin:
    def test_non_admin_blocked(self, user_a):
        r = session.get(f"{API}/admin/stats", headers={"Authorization": f"Bearer {user_a['token']}"})
        assert r.status_code == 403

    def test_admin_stats(self, admin_token):
        r = session.get(f"{API}/admin/stats", headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200
        d = r.json()
        for k in ["total_users", "verified_users", "pending_kyc", "total_reviews", "user_limit"]:
            assert k in d
        assert d["user_limit"] == 100000

    def test_kyc_queue(self, admin_token):
        r = session.get(f"{API}/admin/kyc-queue", headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_kyc_approve(self, admin_token, user_a):
        r = session.post(f"{API}/admin/kyc/{user_a['id']}/approve",
                         headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200
        # Verify
        u = session.get(f"{API}/users/{user_a['id']}").json()
        assert u["kyc_status"] == "approved"
        assert u["verified"] is True

    def test_moderation_queue(self, admin_token):
        r = session.get(f"{API}/admin/moderation-queue", headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200

    def test_admin_users(self, admin_token):
        r = session.get(f"{API}/admin/users", headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200
        assert len(r.json()) >= 1

    def test_ban_unban(self, admin_token, user_b):
        rb = session.post(f"{API}/admin/users/{user_b['id']}/ban",
                          headers={"Authorization": f"Bearer {admin_token}"})
        assert rb.status_code == 200
        # banned user me should 403
        rm = session.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {user_b['token']}"})
        assert rm.status_code == 403
        ru = session.post(f"{API}/admin/users/{user_b['id']}/unban",
                          headers={"Authorization": f"Bearer {admin_token}"})
        assert ru.status_code == 200
        rm2 = session.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {user_b['token']}"})
        assert rm2.status_code == 200

    def test_launch_toggle(self, admin_token):
        r1 = session.post(f"{API}/admin/launch", headers={"Authorization": f"Bearer {admin_token}"})
        assert r1.status_code == 200 and r1.json()["launched"] is True
        st = session.get(f"{API}/admin/launch-status").json()
        assert st["launched"] is True
        r2 = session.post(f"{API}/admin/unlaunch", headers={"Authorization": f"Bearer {admin_token}"})
        assert r2.status_code == 200 and r2.json()["launched"] is False

    def test_admin_ai_chat(self, admin_token):
        r = session.post(f"{API}/admin/ai-chat",
                         headers={"Authorization": f"Bearer {admin_token}"},
                         json={"message": "Quanti utenti totali?"})
        assert r.status_code == 200
        d = r.json()
        assert "response" in d and len(d["response"]) > 0
