# Phase 2 (generation bridge) — patch manifest

NEW: backend/app/{log_safety,generation_dispatch,generation_policy,generation_service,tools_verify_generation}.py, backend/tests/{test_dispatch_policy,test_n8n_workflow}.py, backend/tests/n8n_node_harness.js, n8n/veloura.storyspark.json, docs/N8N_SETUP.md, PHASE2_GENERATION_MANIFEST.md
MODIFIED: backend/app/{generation_settings,generation_schemas,main}.py, backend/app/routers/{generation,n8n_callbacks,stories}.py, backend/.env.example, frontend/src/{api/stories.ts,types/story.ts,config/storyOptions.ts,components/StoryCard.tsx,pages/StoriesPage.tsx}, docs/N8N_INTEGRATION_CONTRACT.md, PROJECT_STATUS.md
NOT INCLUDED: real .env files, docker-compose.yml, requirements.txt (no new dependency), the original veloura.json (unchanged), node_modules, media.
Database: no migration (new behaviour uses existing tables/columns).
Hand-merge note: if you edited backend/app/main.py yourself, re-apply: imports of `threading`, `run_sweeper`, `gen_settings`, and the sweeper thread start/stop in `lifespan`.
