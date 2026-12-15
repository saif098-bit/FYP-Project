# Persistence & ownership foundation — patch manifest

NEW: backend/app/pdf_builder.py, backend/app/story_content.py, backend/app/tools_verify_persistence.py, backend/app/routers/library.py, backend/tests/__init__.py, backend/tests/test_pure_helpers.py, docs/STORAGE_AND_BACKUP.md, PHASE1_PATCH_MANIFEST.md
MODIFIED: backend/app/generation_settings.py, generation_models.py, generation_media.py, generation_schemas.py, main.py (2 import/include edits), routers/n8n_callbacks.py, docs/N8N_INTEGRATION_CONTRACT.md, PROJECT_STATUS.md
NOT INCLUDED: .env files, docker-compose.yml, requirements.txt (no new dependency), frontend, media, .venv, node_modules.
Database: no migration; tables created by the existing create_all at startup are unchanged.
If you edited backend/app/main.py yourself: change the router import to `from .routers import auth, generation, library, n8n_callbacks, stories` and add `app.include_router(library.router, prefix="/api")` and `app.include_router(library.history_router, prefix="/api")` before the n8n_callbacks line.
