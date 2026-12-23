"""Follow a private draft across two learner sessions using the built website."""
import secrets
from fastapi.testclient import TestClient
from app.database import engine, SessionLocal
from app.models import User
from app.security import hash_password
from website import app

if engine.url.host != "127.0.0.1" or engine.url.database != "lernova_ci":
    raise RuntimeError("Use a disposable local lernova_ci database")

password = secrets.token_urlsafe(24)
emails = [f"reader-{secrets.token_hex(6)}@example.com" for _ in range(2)]
brief = dict(title="The seedling experiment", topic="Observe how a plant grows towards light",
             age_group="7-11", learning_objectives=["Compare the two seedlings"])
headers = {"X-Requested-With": "StorySpark"}
with TestClient(app, headers=headers) as client:
    assert "Lernova" in client.get("/").text
    assert "image/svg+xml" in client.get("/lernova.svg").headers["content-type"]
    with SessionLocal() as db:
        for email in emails:
            db.add(User(email=email, name="CI learner", password_hash=hash_password(password), is_verified=True))
        db.commit()

    def login(index):
        response = client.post("/api/auth/login", json={"email": emails[index], "password": password})
        assert response.status_code == 200, response.status_code
        assert client.get("/api/auth/me").json()["email"] == emails[index]

    login(0)
    created = client.post("/api/stories", json=brief)
    assert created.status_code == 201, created.status_code
    path = "/api/stories/" + created.json()["id"]
    assert client.get(path).json()["status"] == "draft"
    assert client.post("/api/auth/logout").is_success
    assert client.get(path).status_code == 401
    login(1)
    assert client.get("/api/stories").json()["total"] == 0
    assert client.get(path).status_code == 404
    assert client.put(path, json=brief).status_code == 404
    assert client.delete(path).status_code == 404
    assert client.get("/api/admin/overview").status_code == 403
    assert client.post("/api/auth/logout").is_success
    login(0)
    assert client.get(path).json()["title"] == brief["title"]
    assert client.delete(path).is_success
    assert client.get(path).status_code == 404
print("Verified session isolation, persistence, ownership and removal of a synthetic draft.")

