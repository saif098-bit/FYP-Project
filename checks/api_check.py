from fastapi.testclient import TestClient
from app.database import engine
from app.main import app

assert engine.url.database == "lernova_ci" and engine.url.host == "127.0.0.1"
with TestClient(app) as client:
    assert client.get("/api/health").json() == {"status": "ok"}
    assert client.get("/api/stories").status_code == 401
    assert client.get("/api/auth/me").status_code == 401
    assert client.post("/api/auth/login", json={}).status_code == 403
    assert client.post("/api/auth/login", headers={"X-Requested-With": "StorySpark"},
                       json={}).status_code == 422
    routes = client.get("/openapi.json").json()["paths"]
    for route in ["/api/story-ideas", "/api/story-directions", "/api/stories"]:
        assert "post" in routes[route], route

