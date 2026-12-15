# Phase 3 (guided story experience + History) — patch manifest

NEW (frontend): src/types/library.ts, src/api/library.ts, src/utils/experience.ts, src/utils/download.ts,
  src/components/{MediaImage,VideoPlayer,DownloadButton,ComicViewer,StepNav,ExperienceView,HistoryCard}.tsx,
  src/pages/{HistoryPage,StoryExperiencePage}.tsx, tests/experience.test.mjs, tsconfig.test.json
MODIFIED (frontend): src/App.tsx (2 routes), src/components/AppLayout.tsx (History nav item), src/components/Icon.tsx (3 icons),
  src/components/StoryCard.tsx (Open story button), src/styles/app.css (appended block + bottom bar 4 columns), package.json (adds the "test" script only)
MODIFIED (backend): backend/app/routers/library.py (History also lists running/failed), backend/app/tools_verify_generation.py (2 more checks)
DOCS: docs/N8N_INTEGRATION_CONTRACT.md, docs/STORAGE_AND_BACKUP.md, PROJECT_STATUS.md, PHASE3_PATCH_MANIFEST.md
NOT INCLUDED: .env files, node_modules, media, generated data, n8n workflow (unchanged in this phase), requirements.txt, package-lock.json.
No database migration. No new dependency. After merging add to .gitignore:  frontend/.test-build/
