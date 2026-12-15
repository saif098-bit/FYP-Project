# StorySpark Phase 3B — Milestone 1 Patch Manifest

Contains ONLY Phase 3B milestone 1 changes. Phase 1 and Phase 2 files are not included.

| File | Status | Review note |
|---|---|---|
| `backend/app/main.py` | MODIFIED | Two import changes and two `include_router` lines. If you edited this file yourself, apply those lines by hand instead (see below). |
| `backend/app/generation_settings.py` | NEW | Own settings class; `config.py` untouched |
| `backend/app/generation_models.py` | NEW | `generation_jobs`, `generation_job_events`, `story_assets` |
| `backend/app/generation_schemas.py` | NEW | |
| `backend/app/generation_media.py` | NEW | |
| `backend/app/generation_security.py` | NEW | |
| `backend/app/tools_job_token.py` | NEW | Developer tool for testing |
| `backend/app/routers/n8n_callbacks.py` | NEW | |
| `backend/app/routers/generation.py` | NEW | |
| `docs/N8N_INTEGRATION_CONTRACT.md` | NEW | Hand this to the n8n side |
| `PROJECT_STATUS.md` | MODIFIED | Phase 2 content kept, Phase 3B section appended. Back-up is made by the merge command. |
| `PHASE3B_M1_MANIFEST.md` | NEW | |

## NOT included (your local files are safe)
`.env`, `backend/.env`, `frontend/.env`, `docker-compose.yml`, `frontend/src/index.css`, `start-dev.bat`, `start-dev.ps1`, `requirements.txt`, `package*.json`, `.gitignore`, all frontend files, `.venv`, `node_modules`.

## If you edited `backend/app/main.py`
Add `from . import generation_models  # noqa: F401` and change the router import to `from .routers import auth, generation, n8n_callbacks, stories`. After `app.include_router(stories.router, prefix="/api")` add `app.include_router(generation.router, prefix="/api")` and `app.include_router(n8n_callbacks.router, prefix="/api")`.

## New environment variables
Optional, in `backend/.env` only. See section 11 of the contract.

## Database change
Next backend start creates three new tables. Existing tables and data are not modified.
