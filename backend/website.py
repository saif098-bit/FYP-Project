"""Serve the built StorySpark website and API on one origin."""
from pathlib import Path

from fastapi import HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.main import app

DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="site-assets")


@app.get("/{page:path}", include_in_schema=False)
def website(page: str):
    if page == "api" or page.startswith("api/"):
        raise HTTPException(status_code=404)
    path = (DIST / page).resolve()
    if path.parent == DIST and path.is_file():
        return FileResponse(path)
    if "." in page.rsplit("/", 1)[-1]:
        raise HTTPException(status_code=404)
    return FileResponse(DIST / "index.html", headers={"Cache-Control": "no-cache"})
