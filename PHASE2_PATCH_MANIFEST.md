# StorySpark Phase 2 Patch — Manifest

Extract this archive over your existing Phase 1 project folder (the folder that contains `backend`, `frontend` and `docker-compose.yml`).

## Files in this patch

| File | Status | Review note |
|---|---|---|
| `backend/app/main.py` | MODIFIED | Adds the stories router, PUT/DELETE to CORS, and nested-field error mapping. You have not edited this file in Phase 1. |
| `backend/app/models.py` | MODIFIED | Adds the Story model only. Existing User/OtpCode models unchanged. |
| `backend/app/story_options.py` | NEW |  |
| `backend/app/story_schemas.py` | NEW |  |
| `backend/app/routers/stories.py` | NEW |  |
| `frontend/src/App.tsx` | MODIFIED | Adds the new protected routes. |
| `frontend/src/api/client.ts` | MODIFIED | Only widens the HTTP method type to include PUT and DELETE. |
| `frontend/src/api/stories.ts` | NEW |  |
| `frontend/src/config/storyOptions.ts` | NEW |  |
| `frontend/src/types/story.ts` | NEW |  |
| `frontend/src/utils/format.ts` | NEW |  |
| `frontend/src/utils/storyValidation.ts` | NEW |  |
| `frontend/src/hooks/useErrorMessage.ts` | NEW |  |
| `frontend/src/styles/app.css` | NEW |  |
| `frontend/src/components/Alert.tsx` | MODIFIED | Info alerts now use an info icon. |
| `frontend/src/components/Icon.tsx` | MODIFIED | Adds six icons (plus, home, trash, user, arrow-left, info). |
| `frontend/src/components/AppLayout.tsx` | NEW |  |
| `frontend/src/components/ConfirmDialog.tsx` | NEW |  |
| `frontend/src/components/EmptyState.tsx` | NEW |  |
| `frontend/src/components/ListSkeleton.tsx` | NEW |  |
| `frontend/src/components/ObjectivesInput.tsx` | NEW |  |
| `frontend/src/components/SelectField.tsx` | NEW |  |
| `frontend/src/components/StoryCard.tsx` | NEW |  |
| `frontend/src/components/TextAreaField.tsx` | NEW |  |
| `frontend/src/pages/DashboardPage.tsx` | MODIFIED | Replaces the Phase 1 placeholder dashboard. |
| `frontend/src/pages/StoriesPage.tsx` | NEW |  |
| `frontend/src/pages/StoryFormPage.tsx` | NEW |  |
| `PROJECT_STATUS.md` | MODIFIED | Documentation only. If you added your own notes, copy them back from the backup. |
| `PHASE2_PATCH_MANIFEST.md` | NEW |  |

## Deliberately NOT included (your local settings are safe)

- `.env`, `backend/.env`, `frontend/.env` (database password, SECRET_KEY, Gmail App Password)
- `.env.example` files (unchanged; Phase 2 adds no new environment variables)
- `docker-compose.yml` (your port 5433 change stays)
- `frontend/src/index.css` (your Sign out CSS fix stays; Phase 2 styles are in the new `styles/app.css`)
- `package.json`, `package-lock.json`, `requirements.txt` (no new dependencies)
- `start-dev.bat`, `start-dev.ps1`, `README.md`
- `node_modules`, `.venv`, caches, build output

## New environment variables

None.

## Database change

On the next backend start, one new table `stories` is created automatically. Existing tables and data are not modified.
