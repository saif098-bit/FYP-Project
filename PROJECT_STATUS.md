# PROJECT_STATUS — StorySpark AI

**Project:** StorySpark AI — AI-Powered Visual Learning for Kids (FYP)
**Team:** Saifullah (AI / Backend / System), Azam Farooq Khan (Frontend / System)
**Phase:** Phase 3B — Generation bridge (FastAPI ⇄ n8n). M1 delivered; **Persistence & ownership foundation ("Phase 1" of the new plan) delivered — see the last section.** Earlier phases preserved.
**Status:** Phase 1 CLOSED. Phase 2 done per owner. Phase 3B milestone 1 CODE COMPLETE but NOT YET VERIFIED on the owner's machine (see "Phase 3B M1 tests"). Do not start milestone 2 until the owner confirms M1.

## Architecture
Browser (React) → FastAPI (`/api/*`) → PostgreSQL (Docker). The frontend never touches the database and holds no secrets. In development Vite proxies `/api` to `127.0.0.1:8000`, so the session cookie is same-origin.

## Stack
- Frontend: React 18, Vite 5, TypeScript, react-router-dom 6, framer-motion, plain CSS
- Backend: FastAPI, SQLAlchemy 2, psycopg2, pydantic v2, bcrypt, PyJWT, smtplib (Gmail SMTP)
- Database: PostgreSQL 16 (docker-compose), tables `users`, `otp_codes` (created on startup)

## Authentication design
- Passwords: bcrypt (cost 12). Max 72 bytes enforced.
- Session: JWT in an httpOnly, SameSite=Lax cookie (Secure when `COOKIE_SECURE=true`). "Keep me signed in" = 30-day cookie, otherwise session cookie (12h token). Tokens embed a password fingerprint, so changing the password invalidates old sessions.
- CSRF: all non-GET requests need `X-Requested-With: StorySpark` (forces CORS preflight) plus SameSite cookie and restricted CORS origin.
- OTP: 6 digits via `secrets`, stored only as HMAC-SHA256, 10-minute expiry, 5 attempts, 60s resend cooldown, 5 sends/hour. Never logged.
- Registration: unverified user row + OTP → verify → account verified and signed in → dashboard.
- Login: per IP+email limiter (5 failures / 15 min). Unverified accounts get a fresh code and are sent to the OTP screen.
- Password reset: OTP → short-lived single-use reset token → new password. `forgot-password` returns the same response whether or not the email exists.
- Email delivery is real SMTP. If SMTP is not configured the API returns 503; nothing is faked.

## Completed features (written)
Landing page, register, email OTP, resend with cooldown, login, remember-me, forgot/reset password, protected dashboard shell ("Dashboard — In Development"), logout, toasts + inline errors, responsive layouts, a11y basics (labels, aria-invalid, role=alert, focus rings, reduced motion), per-page titles/meta/OG, favicon, project credit footer.

## Tests performed
Confirmed by the owner on a real local setup (Windows, Docker Desktop, Gmail SMTP):
- Register → real OTP email delivered → OTP verified → redirected to dashboard.
- User persisted in PostgreSQL with `is_verified = true` and a bcrypt (`$2b$12$`) password hash.
- `otp_codes` is empty after verification (used codes are deleted).
- Dashboard renders on a ~375px mobile width (minor Sign out wrapping fixed in `index.css`).
- Python syntax check of all backend files.

Not reported as tested when the phase was closed (re-test before relying on them): sign out / sign in again, wrong-OTP attempt counter, resend cooldown, forgot/reset password end to end, `npm run build`, login/register/OTP screens at mobile width.

## Remaining checklist (not yet confirmed)
- [ ] `npm run build` passes
- [ ] Wrong OTP shows remaining attempts; 5 wrong locks the code; expired code rejected
- [ ] Resend disabled during cooldown, works after
- [ ] Sign out → dashboard URL redirects to login; login works again
- [ ] Forgot password end-to-end; old password stops working; new works
- [ ] Mobile width (~375px) for login/register/OTP; keyboard-only navigation

## Known limitations
- Login/forgot rate limiting is in-memory (single process; resets on restart). Use Redis for multi-process deployments.
- Tables are created with `create_all`; add Alembic migrations before schema changes.
- Registering with an already-verified email reveals that the account exists (standard UX trade-off). Forgot-password does not.
- Gmail SMTP has daily sending limits (fine for an FYP).
- Behind a proxy, client IP for rate limiting needs forwarded-header handling.
- Production needs HTTPS, `COOKIE_SECURE=true`, an absolute `og:image` URL, and `FRONTEND_ORIGIN` set.

## Environment variables
Root `.env`: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`.
`backend/.env`: `DATABASE_URL`, `SECRET_KEY`, `FRONTEND_ORIGIN`, `COOKIE_SECURE`, `COOKIE_SAMESITE`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME` (optional OTP tuning: `OTP_TTL_MINUTES`, `OTP_MAX_ATTEMPTS`, `OTP_RESEND_COOLDOWN_SECONDS`, `OTP_MAX_SENDS_PER_HOUR`).
`frontend/.env`: `VITE_API_BASE_URL` (default `/api`).

## Files
Root: `docker-compose.yml`, `.env.example`, `.gitignore`, `README.md`, `PROJECT_STATUS.md`
Backend: `requirements.txt`, `.env.example`, `app/{config,database,models,security,rate_limit,emailer,otp,schemas,main}.py`, `app/routers/auth.py`
Frontend: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.env.example`, `public/*` (favicons, og-image, robots.txt), `src/assets/*` (logo crops), `src/{main,App}.tsx`, `src/index.css`, `src/api/*`, `src/context/*`, `src/hooks/*`, `src/utils/validation.ts`, `src/components/*`, `src/pages/*`
n8n: untouched.

## Local setup notes (this machine)
- Existing containers use ports 5678 (n8n), 5000 (Piper), 5432 (flyrank DB), so the StorySpark DB is published on **5433** and `DATABASE_URL` uses `localhost:5433`.
- Local files that must never be overwritten by a phase update: `.env`, `backend/.env`, `frontend/.env`, `docker-compose.yml` (port change), `.venv/`, `node_modules/`.

## Phase update convention
Phase zips contain only new or changed source files, laid out with the same folder structure, so they can be extracted over the existing folder ("replace") without touching local config or secrets. Any file that needs a manual change is called out in the release notes.


## Phase 2 — what was added
- Authenticated app shell: sidebar on desktop, top bar + bottom navigation on mobile, skip link, page transitions (reduced-motion respected).
- Dashboard: welcome message, Create New Story button, recent stories (real records only), polished empty state, account panel, honest note that AI generation is not connected.
- Create/Edit story form: title, learning topic/experience, age group (5–7, 7–11; configurable), 1–5 learning objectives, optional story preferences. Client and server validation. Values are saved exactly as entered (no hardcoded topic).
- My Stories: list with loading, empty and error states, edit, and delete with confirmation.
- Backend: `stories` table and `/api/stories` endpoints (list, create, get, update, delete). Every row has `user_id` taken from the session cookie; other users' stories return 404. Drafts only (`status = draft`); nothing is ever marked as generated.
- n8n: untouched. No n8n URLs or keys anywhere in the frontend.

## Database approach (Phase 2)
- Existing database, credentials and tables are untouched. On backend startup `create_all` adds ONE new table, `stories` (non-destructive; it never alters or drops existing tables).
- Credentials stay in `backend/.env` and the root `.env` only. No new environment variables and no new dependencies are required for Phase 2.

## API added
| Method | Path | Notes |
|---|---|---|
| GET | /api/stories?limit=1..100 | Own stories, newest first, plus total |
| POST | /api/stories | Create draft (max 100 per user) |
| GET | /api/stories/{id} | Own story only, else 404 |
| PUT | /api/stories/{id} | Edit own draft only |
| DELETE | /api/stories/{id} | Delete own story only |
All state-changing calls need the existing `X-Requested-With` header and a valid session cookie.

## Phase 2 tests
Actually run in the build sandbox:
- Python syntax check of all backend files: passed.
- TypeScript compile check of all frontend source (Phase 1 + Phase 2) against stub type declarations: no unused imports/variables, no missing modules, no prop mismatches between our own components. This is NOT a real `npm run build` (no internet, so React/router/framer-motion types were stubbed).
- Patch archive: extracted over a copy of the Phase 1 project containing fake `.env`, `backend/.env`, `frontend/.env` and a modified `docker-compose.yml`; all of those were byte-identical afterwards, all patch files landed in the right place.

NOT run (no internet, Docker, PostgreSQL or browser in the sandbox) — please test locally:
- [ ] Backend starts and creates the `stories` table (`docker exec -it storyspark-db psql -U storyspark -d storyspark -c "\dt"`)
- [ ] `npm run build` passes in `frontend`
- [ ] Phase 1 still works: register/login/logout
- [ ] Signed out: opening /dashboard, /stories, /stories/new redirects to login
- [ ] Create story with invalid data shows messages; valid data saves and appears in My Stories and in PostgreSQL (`select title, topic, age_group, status from stories;`)
- [ ] Edit and delete a draft
- [ ] Second account sees an empty My Stories; opening the first account's /stories/<id>/edit URL shows "couldn't find that story"
- [ ] Dashboard empty state (new account) and recent stories (account with drafts)
- [ ] Error state: stop the backend, reload My Stories, see the error with "Try again"
- [ ] Mobile width (~375px) for dashboard, stories, form
- [ ] Browser console shows no errors

## Phase 2 files
New: `backend/app/story_options.py`, `backend/app/story_schemas.py`, `backend/app/routers/stories.py`, `frontend/src/api/stories.ts`, `frontend/src/config/storyOptions.ts`, `frontend/src/types/story.ts`, `frontend/src/utils/format.ts`, `frontend/src/utils/storyValidation.ts`, `frontend/src/hooks/useErrorMessage.ts`, `frontend/src/styles/app.css`, `frontend/src/components/{AppLayout,ConfirmDialog,EmptyState,ListSkeleton,ObjectivesInput,SelectField,StoryCard,TextAreaField}.tsx`, `frontend/src/pages/{StoriesPage,StoryFormPage}.tsx`, `PHASE2_PATCH_MANIFEST.md`.
Modified: `backend/app/main.py` (router, CORS methods, validation error field mapping), `backend/app/models.py` (Story model), `frontend/src/App.tsx` (routes), `frontend/src/api/client.ts` (PUT/DELETE), `frontend/src/components/Alert.tsx` (info icon), `frontend/src/components/Icon.tsx` (new icons), `frontend/src/pages/DashboardPage.tsx` (replaced placeholder), `PROJECT_STATUS.md`.

## Phase 2 known limitations
- No AI generation: stories stay drafts until the FastAPI → n8n bridge exists (later phase).
- No pagination in My Stories beyond a 100-story cap per user; no search or filtering.
- Age groups are defined in two places (backend `story_options.py`, frontend `storyOptions.ts`); change both.
- Tables are created by `create_all`; add Alembic before changing existing tables.
- Deleting a story is permanent (no trash/undo).

## Next recommended phase
After the Phase 2 checklist passes: Phase 3 — connect story drafts to the generation pipeline through FastAPI (status tracking: queued / generating / completed / failed), without exposing n8n to the browser.


---

# Phase 3B — Generation bridge (FastAPI ⇄ n8n)

## Scope reminder
Frontend → FastAPI → existing n8n workflow. The browser never calls n8n and never sees provider keys. The n8n workflow is edited separately by the owner from `docs/N8N_INTEGRATION_CONTRACT.md`; this repo's Phase 3B does **not** modify it.

## Findings used (Phase 3A analysis of `FYPP_2_accounts__7_.json`)
- Workflow has only a manual trigger and a hardcoded `Input` node (topic, age_group, learning_objective). No webhook, job id, callback or status mechanism.
- All outputs (scene images, comic pages, MP4) exist only as in-memory n8n binary data; nothing is saved and there is no PDF.
- Three Groq keys are written inside Code nodes: rotate them and move them to n8n credentials.
- The Phase 1/2 zips contain no Phase 3 code; Phase 3A itself was analysis only.

## Create Story form: the five fields (verified in code)
| Field | Form label | Required? |
|---|---|---|
| `title` | Story title | yes (3–120) |
| `topic` | Learning topic / experience | yes (3–300) |
| `age_group` | Target age group | yes (`5-7`, `7-11`) |
| `learning_objectives` | Learning objectives | **yes, at least 1 (max 5)** |
| `notes` | Story preferences (optional) | **no** |
Only `notes` is optional in the current code. If the owner intends two optional fields, objectives must be made optional in a separate, explicit change (decision D2 in the contract). Nothing was changed to validation in M1.

## Planned milestones
1. **M1 (this delivery):** integration contract, DB tables, callback + upload + complete/fail endpoints, read-only generation status endpoint.
2. M2: `POST /api/stories/{id}/generate`, queue/dispatcher (concurrency 1, per-user limit, retries, stale sweeper), n8n webhook call. Requires the n8n webhook to exist.
3. M3: media serving (ownership-checked, Range for MP4), Story Library cards with real covers, Story Workspace (Overview, Comic reader, Video, Generation Progress; Quizzes stays reserved for Phase 4).
4. M4: real PDF export built from the stored page images, delete-story media cleanup, polish and end-to-end test with two users.

## M1 — what changed
New backend files: `app/generation_settings.py`, `app/generation_models.py`, `app/generation_schemas.py`, `app/generation_media.py`, `app/generation_security.py`, `app/tools_job_token.py`, `app/routers/n8n_callbacks.py`, `app/routers/generation.py`.
Modified: `app/main.py` (imports the new models and includes two routers; nothing else changed).
Docs: `docs/N8N_INTEGRATION_CONTRACT.md`, `PHASE3B_M1_MANIFEST.md`, this file.
Not touched: `.env` files, `docker-compose.yml`, `frontend/src/index.css`, `start-dev.*`, `config.py`, `models.py`, all Phase 2 frontend files, the n8n workflow and all containers.

## M1 — API added
| Method | Path | Caller |
|---|---|---|
| GET | /api/stories/{id}/generation | Browser (cookie, owner only) |
| POST | /api/internal/n8n/jobs/{job_id}/progress | n8n (Bearer job token) |
| PUT | /api/internal/n8n/jobs/{job_id}/assets/{kind}?index=n | n8n, raw binary |
| POST | /api/internal/n8n/jobs/{job_id}/complete | n8n |
| POST | /api/internal/n8n/jobs/{job_id}/fail | n8n |

## M1 — database / configuration impact
- On next backend start `create_all` adds three tables: `generation_jobs`, `generation_job_events`, `story_assets`. `stories`, `users`, `otp_codes` are not altered.
- New optional variables in `backend/.env` (defaults exist; only `N8N_CALLBACK_SECRET` is needed to test M1): `N8N_CALLBACK_SECRET`, `N8N_CALLBACK_BASE_URL`, `N8N_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET`, `MEDIA_DIR`, `MAX_IMAGE_MB`, `MAX_VIDEO_MB`, `MAX_COMIC_PAGES`.
- No new Python or npm dependencies.
- Media folder `backend/media/` is created on first upload; add it to your `.gitignore`.

## M1 tests
Actually run in the build sandbox:
- Python syntax check of all backend files: passed.
- Unit checks of the pure helpers (file-type detection from bytes, safe file naming, per-job token: works only for its own job, attempt and secret): passed.
- Static check that every relative import in the backend resolves: no problems in new code.
- Patch archive extracted over a copy of the merged Phase 1+2 project containing fake `.env` files, a modified `docker-compose.yml`, `index.css` and start scripts: all protected files byte-identical afterwards.

NOT run (no FastAPI, PostgreSQL, Docker or n8n available in the sandbox) — please test locally; commands are in the delivery message:
- [ ] Backend starts; the three new tables exist
- [ ] Phase 1/2 still work (register/login, create/edit/delete a draft)
- [ ] Callback without token or with a wrong token returns 401
- [ ] Progress call moves the job to `running` and the story to `generating`
- [ ] Upload of a JPEG page succeeds; a PNG sent as `image/jpeg` returns 415
- [ ] `complete` before the video exists returns 409 `incomplete_assets`
- [ ] After video + page uploads, `complete` succeeds and the story shows `completed`
- [ ] `GET /api/stories/{id}/generation` shows the real stages; a second account gets 404

## Known limitations / risks
- No dispatcher yet (M2): jobs are not created by the app, so M1 is tested with a manually inserted job row.
- Deleting a story removes its DB rows but not media files on disk (cleanup is in M4; no media exists before M2).
- Uploads are written by the API process to local disk; fine for one machine, not for multiple servers.
- Callback endpoints rely on the per-job token only; keep them off the public internet.
- Tables still come from `create_all`; add Alembic before altering existing tables.
- `stories.status` is reused for the new states (no schema change); `PUT /stories/{id}` still allows editing drafts only.

## Next step
Owner runs the M1 checklist and confirms. Then M2 (queue and dispatcher) once the n8n webhook from the contract exists.


---

# Persistence & ownership foundation ("Phase 1" of the guided-experience plan)

## Verified current state (read from the zip + workflow JSON, not assumed)
| Question | Answer |
|---|---|
| What already worked | Auth, story drafts (Phase 2), M1 callback endpoints writing files to disk + DB rows (`story_assets`), per-job tokens, ownership-checked status endpoint |
| What was partial | Files were saved but **nothing could read them back** (no media/PDF/history endpoint); relative `MEDIA_DIR` was resolved against the shell's current folder (a different start folder = "lost" stories); intro pages and story pages were mixed in `comic_page` |
| What is missing | n8n side: the workflow still has only a manual trigger + hardcoded `Input`, and calls none of the callbacks, so **no real story is saved yet**; `POST /generate` + dispatcher; frontend screens (Get Curious / Watch / Remember, History) |
| Storage | PostgreSQL volume `storyspark_pgdata` + `backend/media/<user>/<story>/<job>/…` on the local disk. Persistent across restarts; local only (not cloud). See `docs/STORAGE_AND_BACKUP.md` |
| Schema | Existing tables are sufficient. **No migration**: new asset kinds fit `story_assets.kind` (String(20)); story text is stored in the existing JSON column `generation_jobs.result` |
| Must not change | Login/register UI and routes, Phase 2 story CRUD, the n8n generation logic (untouched in this phase) |

## What was changed
- New asset kinds `scene_image` and `intro_page`; `comic_page` now means **story pages only** (numbered from 1). Intro pages stay stored (and inside the video) but are excluded from recap and PDF.
- Pages are JPEG-only (what the workflow produces) so the PDF embeds stored bytes unchanged — no new dependency.
- `complete` accepts optional `content` (curiosity question, final answer, key facts, characters, scenes); stored in `generation_jobs.result`.
- `MEDIA_DIR` relative paths anchored to `backend/`.
- New read endpoints (cookie auth, ownership enforced in every query): `GET /api/history`, `GET /api/stories/{id}/experience`, `GET /api/stories/{id}/media/{kind}` (Range + `download=1`), `GET /api/stories/{id}/comic.pdf`.
- Contract bumped to v2 with the exact n8n node → upload mapping.

## Tests
**Actually run (build sandbox, Python 3.12):**
- `python -m unittest discover -s tests -t .` in `backend/`: 13 tests, all OK — file naming, JPEG-only pages, content sniffing, path-traversal guard, download names, content sanitizer, JPEG header parser (RGB/gray/progressive; rejects PNG, CMYK, truncated, missing), PDF structure + cross-reference offsets, PDF opened by poppler (`pdfinfo`: 3 pages, correct sizes, title; `pdftoppm` renders 3 pages), non-ASCII title.
- `py_compile` of every backend file, and an AST check that every relative import/name in `backend/app` resolves.
**NOT run (FastAPI, SQLAlchemy, PostgreSQL, Docker, n8n unavailable in the sandbox; no internet):**
- The new routes and schema changes (library.py, n8n_callbacks.py edits). They are compiled and import-checked only.
- Restart-survival, cross-account 404s, Range streaming, authenticated download — run `python -m app.tools_verify_persistence seed|check|cleanup` on your machine (it exercises exactly these, through the real callback API).
- Any real n8n run; real video (the tool uses a synthetic MP4); the Vite proxy with video.

## Remaining / next phase (not started; waiting for approval)
1. n8n: Webhook trigger + `Input` mapping + progress/upload/complete/fail calls per contract v2 (and move the hardcoded Groq keys to credentials).
2. `POST /api/stories/{id}/generate`, dispatcher/queue, stale-job sweeper (M2).
3. Frontend: History, Get Curious → Watch → Remember, PDF/MP4 buttons (M3).
4. Delete-story media cleanup; Alembic before any future column change.


---

# Phase 2 — FastAPI ⇄ n8n generation bridge

## Verified facts from the supplied files
- `veloura.json` had only a manual trigger and a hard-coded `Input` node (3 fields). `Story Planner` is the **only** node that reads `Input`; the planner invents a ≤6-word `title` (used on the video cover) and outputs `adventure_question`, `final_answer`, `key_facts`, `characters_needed` (the curiosity question exists; nothing was invented).
- Scene images: `Verify All Scenes Generated` → binary `image` (JPEG) with `scene_number`. Pages: `Add Opening Pages` → binary `data` (JPEG) with `page_kind` = `meet_the_characters` | `todays_adventure` | `comic` and `page_number` (story pages are shifted +2). Video: `Render Video` → binary `video`. Narration is only used inside the video (`Piper Scene TTS` is disabled); no separate narration asset exists or is needed by the frontend today.
- `docker-compose.yml` defines only PostgreSQL (`storyspark-db`, volume `storyspark_pgdata`, 127.0.0.1:5433). The n8n and `video-service` containers, their names, networks and ports are **not** in the supplied files; the webhook URL therefore comes from `N8N_WEBHOOK_URL` and was not verified.

## Built
- Backend: `POST /api/stories/{id}/generate` (queued job; idempotent while active; 1 active job/user; daily cap; refuses completed stories), dispatcher + queue + stale-job sweeper (`generation_service.py`, started from the app lifespan), n8n client (`generation_dispatch.py`), `POST /api/internal/n8n/executions/fail` (shared-secret auth, used by the n8n error handler), secret redaction (`log_safety.py`), delete blocked while generating.
- Workflow `n8n/veloura.storyspark.json` (original untouched): webhook trigger, `Input` reads the real request, planner prompt gets the requested title + preferences, 9 progress side-branches, upload + complete after `Render Video`, error handler. Import/activation: `docs/N8N_SETUP.md`.
- Frontend (no visual redesign): "Generate story"/"Try again" button on the story card, status labels, 5-second refresh while a story is generating.
- Contract updated (`docs/N8N_INTEGRATION_CONTRACT.md`), `.env.example` extended.

## Tests actually run (build sandbox)
- `python -m unittest discover -s tests -t .` in `backend/`: **39 tests OK** (13 from the previous phase + 26 new): dispatcher against a fake n8n webhook (secret header, exact payload, no user id/e-mail, wrong secret, inactive workflow 404, 500, unreachable, timeout, no secret/token/path in logs), stale-job policy, redaction, workflow structure (all 88 original links intact, 14 added, unique names, authenticated webhook, no secret literals, side-branch ordering), and the **real Code-node source and expressions** run under Node.js 22 with a mocked n8n against a fake StorySpark server (real inputs reach `Input` and the planner prompt; manual run keeps the example and sends nothing; 14 progress events with execution id; intro vs story pages split and numbered; scene images by `scene_number`; content stored; bad token / finished job / unknown page kind / unconfirmed upload all fail loudly). 4 deliberate mutations of the workflow were each caught by the tests.
- Frontend `tsc --noEmit`: OK. Python compile + static import/cycle check of every backend file: OK.

## NOT run (needs your machine)
FastAPI/SQLAlchemy/PostgreSQL/Docker/n8n are unavailable in the build sandbox, so **none of the new database/route code was executed** (generate endpoint, dispatcher, sweeper, callback changes, execution-fail endpoint, delete guard) and the workflow was never run inside a real n8n. Provided executable tests: `python -m app.tools_verify_generation run | check | cleanup` (fake n8n; covers valid request, input propagation, completion + asset persistence, failure, duplicate and 5-simultaneous submits, callback authentication, user A vs B, n8n down, restart persistence) — see its header. Also unverified: the Vite proxy with video, real video-service MP4 type, concurrent load.

## Known limitations / decisions
- Retry after failure = new job (attempt stays 1). No automatic retries.
- Concurrency 1 (free API tiers, single video renderer). Queue is in the database; restart-safe.
- n8n stores the per-job callback token in its execution history (useless once the job ends).
- Groq keys inside the original Code nodes are still there: rotate and move to credentials.
- Deleting a story does not delete its files yet (unchanged).

## Next (not started)
Phase 3: History screen and the three-step experience (Get Curious → Watch → Remember), PDF/MP4 buttons, media cleanup on delete.


---

# Phase 3 (final) — guided story experience and History

## Final architecture
```
React/Vite  --/api (cookie, same origin via the Vite proxy)-->  FastAPI  -->  PostgreSQL + MEDIA_DIR
n8n (webhook trigger, one POST per run)  -->  FastAPI callbacks  -->  PostgreSQL + MEDIA_DIR
```
- **Routes added:** `/history` (HistoryPage) and `/stories/:storyId/learn?step=curious|watch|remember` (StoryExperiencePage). Both sit inside the existing signed-in layout; a "History" entry was added to the existing sidebar and mobile bar.
- **Step 1 Get Curious:** the saved scene image (`curious_image_url`: the cover if n8n sent one, else scene 1, which is the calm set-up scene and shows no problem) and the question the workflow already produces (`content.curiosity_question` = planner field `adventure_question`). A question is shown only if it is a real question (ends with "?", 8 to 200 characters), contains no "because" and does not contain the stored final answer. Otherwise a fixed title-only prompt is used ("What do you think will happen in "<title>"? ..."). Nothing else from the story text is shown before the video.
- **Step 2 Watch the Story:** `<video>` streaming the saved MP4 from `/api/stories/:id/media/video` (HTTP Range, so seeking works), poster = the Step 1 picture, "Download video" (`?download=1`, checked with a 1-byte range request first so a missing file shows a message instead of saving an error page). The MP4 is exactly what n8n rendered: cover card, Meet the Characters, Today's Adventure, chapters, closing card (verified by extracting frames from your real MP4).
- **Step 3 Remember the Story:** only `assets.comic_pages` (backend kind `comic_page`, written by n8n from items whose `page_kind` is `comic`, renumbered from 1). `intro_page` files (`meet_the_characters`, `todays_adventure`) are stored but never requested by the recap or the PDF. One page at a time with Previous/Next, "Page X of N", a progress bar and arrow-key support. "Download comic PDF" (`/api/stories/:id/comic.pdf`, built on request by the dependency-free `pdf_builder` from the stored JPEGs).
- **History:** the signed-in user's stories that were sent for generation (running, failed, completed), newest first, 12 per page with "Show more". Completed: thumbnail, "Open story", quick Video and PDF downloads. Failed: "Try again". Running/queued: status text; the list refreshes every 5 s only while something is in progress. Drafts stay in My Stories. My Stories gained an "Open story" button on Ready cards.
- **Resume:** the step is in the URL; the last step reached is also remembered in the browser's localStorage per story as a convenience (the story itself is only ever read from the server). Opening a story from History never calls n8n and never starts a generation.
- **Missing files:** every picture and the video show a clear message with "Try again"; downloads show a toast with the server's message. No broken images, no fabricated files.
- **Backend change:** `GET /api/history` now lists running and failed generations as well (previously completed only). Nothing else on the server changed in this phase.
- **Design:** existing components and CSS variables were reused; the new CSS is appended to `app.css` with new class names only (one existing rule changed: the mobile bottom bar has 4 columns instead of 3 because of the new History entry).

## Storage (accurate)
- Database: PostgreSQL in the docker volume `storyspark_pgdata` (users, stories, jobs, assets, story text in `generation_jobs.result`).
- Files: `MEDIA_DIR` (default `backend/media`; a relative value is anchored to `backend/`; an absolute path such as `D:/StorySparkMedia` is recommended). Layout `<user>/<story>/<job>/` with cover/scene/intro/page/video files. The database stores relative references plus owner/story ids.
- All local to this PC. Not cloud storage. Nothing is available while the PC, Docker or the backend is off. Back up the database and `MEDIA_DIR` together (`docs/STORAGE_AND_BACKUP.md`).
- Other copies you may want to manage: `%USERPROFILE%\video-output` (video-service) and the n8n volume `n8n_data`.

## Tests actually executed (build sandbox, 2026-10-19/20)
- Backend unit tests: **39 OK** (also run by you on Windows after the Phase 2 merge).
- Frontend: `tsc --noEmit` clean; **9 unit tests OK** (`npm test`: step order, page clamping, curiosity-question safety and fallback, media URLs, download file names, status helpers, remembered step).
- **Browser tests: 14/14 passed** in headless Chromium. The REAL app sources (`frontend/src`, compiled with the TypeScript compiler, real `main.tsx`/`App`/routes/layout/components) were loaded in the browser and talked to a MOCK backend (an in-memory model of the API that enforces ownership, serves your real 5 story pages, 2 intro cards and 118 s MP4, and builds the PDF with the project's real `pdf_builder`). Passed: landing, login, register and forgot-password pixel-identical before/after the change (desktop and phone width, after asserting the pages really rendered); History list with own stories only, statuses and actions; the full three-step journey in order (question shown, video element loaded and advancing, story pages 1 to 5 in order, no intro page ever requested, Previous/Next states, progress); MP4 download byte-identical to the stored file (24,309,778 bytes, 118.0 s, audio and video streams); PDF download valid with exactly the 5 story pages in order and no intro cards (each rendered page matched to its source image); reopening in a fresh browser session without any generate call; resume at the last step; another user's story and file addresses answer 404 and show no content; signed-out visit goes to login; missing page/PDF/video show a message and retry; running, failed and draft stories; pagination without duplicates; refresh polling only while something is generating; empty History; fallback question; phone layout without horizontal scroll and 4-item bottom bar; keyboard page turning. The only console messages seen are ones the original app already prints (React Router future-flag notices, a framer-motion key notice, reduced-motion notice), checked identical on the untouched Dashboard of the original build.
- Static: backend and tool scripts compile; imports resolve.

## NOT executed (needs your machine; exact steps in the delivery notes)
- The real FastAPI/PostgreSQL behaviour of `/api/history`, `/experience`, `/media/*` (Range) and `/comic.pdf` (this code first ran against a real server only through your Phase 2 generation callbacks). Run `python -m app.tools_verify_persistence seed|check|cleanup` and `python -m app.tools_verify_generation run|check|cleanup`.
- Restart persistence with real services (stop uvicorn, restart Docker, reopen the story).
- Real login, registration, OTP e-mail and password recovery end to end (only their appearance was verified).
- H.264 MP4 playback in your own Chrome (the sandbox browser has no H.264; playback was tested with a WebM re-encode of the same video, and the MP4 itself via download plus frame extraction).
- Server-side authorization with real accounts (covered by the two tools above; the browser tests only prove the UI handles a 404).
- A new generation after the n8n speed/quality edits (those edits are manual and were not run).

## Known limitations
- Local deployment only; not production-ready (no HTTPS, no hosting, single-machine storage, no automated backups, development servers).
- Story panels on one page are crops of one scene picture (pipeline design), so they look similar; not changed.
- Deleting a story leaves its files (non-destructive by design).
- The "last step" memory is per browser, not per account.
- The Groq keys written inside the original n8n Code nodes must still be rotated.
- Unrelated: n8n logs repeat errors from an expired Gmail Trigger in another workflow.

## Final checklist
- [x] Get Curious: saved scene image + workflow question (safe fallback), no ending/moral shown. (browser-tested with mock backend)
- [x] Watch the Story: authorized MP4 streaming and download; video keeps its introduction cards. (frames of your real MP4 inspected)
- [x] Remember the Story: story pages only, original order, Previous/Next, progress, PDF of story pages only. (browser-tested; PDF validated)
- [x] History with running/failed/completed handling, pagination, quick downloads. (browser-tested)
- [x] Server-side ownership checks on every route (code) ; UI behaviour on 404 (browser-tested). [ ] real-server authorization run: UNVERIFIED until you run the tools.
- [x] Opening a saved story never triggers generation. (browser-tested)
- [ ] Restart persistence with real services: UNVERIFIED until you run the steps.

## Follow-up fix after the Phase 3 merge (stale wording)
- Removed the old "Story generation is not connected yet" text from the Dashboard note and the Create/Edit form; the My Stories header no longer says "saved as drafts" for every story; the Edit button now appears only on drafts (the server refuses edits after generation). Verified in the browser test `screens_no_longer_say_generation_is_not_connected`.
## Frontend transformation · November 2026

The existing React 18 / TypeScript application uses Vite, React Router and Framer Motion. FastAPI owns sessions, OTP, stories, generation, media and progress. PostgreSQL stores the account-scoped records. The studio posts title, topic, age group, objectives and preferences. Registration sends name, email, password and confirmation. The application has no billing, notification inbox, role membership or editable account settings API.

The audit covered the public home, registration, sign-in, reset and verification, dashboard, creation/edit, My Stories, History, learner progress, experience and missing-page routes. Shared components already implement dialogs, toasts, skeletons, password validation, video playback, comic pagination and activity feedback. The previous home offered limited product demonstration and discovery. The dashboard lacked direct routes into saved media. Selected age groups and progress states needed clearer hierarchy.

### Research and design decisions

Public-page text and product documentation informed this design. Authenticated competitor dashboards and live motion were not independently tested.

- [Canva](https://www.canva.com/) and [Gamma](https://gamma.app/) organise discovery around deliverable types. Expose the actual movie, comic and activity as distinct entry points.
- [Linear](https://linear.app/) and [Framer](https://www.framer.com/) use product demonstrations alongside positioning. Build an explorable lesson from StorySpark output.
- [Notion](https://www.notion.com/) separates product tours and audience navigation. [MagicSchool](https://www.magicschool.ai/) describes educator tasks and shows a workspace preview. Give teachers and parents specific examples.
- The Duolingo and Khan Academy homepages exposed little readable content. Their [illustrated lesson walkthrough](https://blog.duolingo.com/component-sessions/) and [role-based help navigation](https://support.khanacademy.org/hc/en-us) informed the practice interaction and audience sections.

Use deep forest ink, warm paper, sage surfaces and restrained gold for emphasis. Serif headlines pair with the existing sans-serif controls. Use 8/16/24/32px spacing intervals, 12–24px corner radii, visible focus and user-controlled motion. Keep account actions, failure recovery and media access on the existing API.
### Implementation and acceptance

The public route includes responsive anchor navigation, a lesson cover, eight capability descriptions, six learning steps, educator and family sections, and a hands-on lesson preview. The preview uses a generated character introduction, a six-second silent excerpt, two comic pages and a sample activity. Its controls are public and do not write learner records. The signed-in reader serves private full-length media and graded activities through the existing endpoints.

Authentication keeps its original request schemas and adds a contextual split layout, sample artwork and compact mobile header. Dashboard shortcuts use actual account history. Completed recent stories can display their available cover and material counts. The guided studio retains editable pitches, age selection, objectives, direction, review and draft submission. In-progress story cards link to the backend-reported generation stage. The learner view includes character details when available, protected video, paginated comic and activities. Public privacy and use pages describe the project; the deployment owner should review them before public release.

- Vite production build and TypeScript check passed. Frontend suite 10/10. Backend suite 42/42.
- Windows Edge smoke tests at 390, 768, 1024 and 1440 pixels covered home, notices, login, signup, verification, forgot-password entry, missing page, dashboard, studio, edit draft, stories, history, progress and the four saved-story steps. No horizontal overflow at these widths. Visible loaded images passed the successful-load check. A laptop overflow in story actions was fixed and retested.
- Browser interactions passed for signup validation, sign-in/out, mobile public menu, demo video metadata, public comic pagination and activity feedback, signed-in video playback, protected comic pagination, story brief and draft save. The final browser sweep recorded no JavaScript exceptions or console.error calls.
- A separate loopback FastAPI test used the isolated PostgreSQL database and captured test codes at the mail boundary. Registration, OTP verification, login/logout, reset-code exchange and login with the changed password passed. Live inbox delivery was outside this run.
- Tests used the existing completed Yellow Watering Can story. Fresh provider-backed story generation, production hosting, cross-browser accessibility certification and assistive-technology user testing remain unverified. Provider quotas and automated visual-review false positives remain backend limitations.

## December 2026 · Research and reliability pass

### Architecture and audit

The React/Vite studio submits a story brief to FastAPI. PostgreSQL stores account-owned stories, generation jobs and activity results. FastAPI dispatches to Veloura and receives authenticated progress, upload and completion callbacks. The audited workflow export has 102 nodes and 90 connection entries. The principal paths are story planning and structured output, character bible and references, scene prompts and reference routing, bounded visual review and redraw, narration and Piper, comic planning and layout, quiz validation, local video rendering, upload and completion. Checkpoint and dispatcher behavior beyond the existing regression fixtures still needs live fault-injection verification.

Execution #1310 logged 666 seconds of vision pauses and 251 seconds in comic response recovery. The disconnect did not establish its cause. The release includes the native comic response node, a per-pass 90-second vision retry-wait budget and panel validation that repairs malformed model output. Vision results without sufficient evidence use the existing unverified preview path. Confirmed mismatches still trigger corrective handling. Existing provider and upload contracts remain in use.

### Competitor evidence and product opportunities

| Product | Publicly documented experience | Opportunity and evidence gaps |
| --- | --- | --- |
| [ZunoTales](https://www.zunotales.com/) | Closest verified match for “Zoonotails.” Describes AI illustrated and narrated stories for ages 3–12, curriculum topics, literacy games and classroom tools. | Task-specific follow-up from saved results is a direction to test. Video, continuity enforcement and assessment internals were not independently established. |
| [Storybird](https://storybird.com/books/) | Art-led authoring, writing curriculum, challenges and educator feedback. [Artwork guide](https://storybird.com/blogentry/use_your_own_images) documents supplied art and uploads. | Preserve educator control of the topic and creative brief. AI generation, video and automated assessment were not established for this Storybird product. |
| [Storywizard](https://www.storywizard.ai/education) | Classroom storytelling and personalized education. Its [family offering](https://www.storywizard.ai/families) documents AI illustrations, character naming, styles and voice or typed ideas. | Learn from guided creation. Animated video and internal character consistency methods were not verified. No signed-in classroom test was performed. |
| [StoryBee](https://storybee.app/app) | Describes AI narration and playback for created stories. | Keep narration and flexible playback central. Age-based assessment, continuity tooling and video were not verified in the reviewed material. |
| PibotC | The exact name and close variants did not yield a verifiable official children's storytelling product. | Identity unresolved. No feature claims made. |

### Research and design implications

| Evidence and question | Result, boundary and decision |
| --- | --- |
| [Mayer and Moreno, 2003](https://arctraining.github.io/instructor-training/files/papers/mayer-reduce-cognitive-load-2003.pdf#page=1). How can audiovisual instruction avoid overloading learners? | Align narration and imagery, remove unrelated details and consider pacing. Multimedia experiments motivate scene-level coherence checks, with transfer measured independently. They do not establish effectiveness for generated stories. |
| [Takacs, Swart and Bus, 2015](https://doi.org/10.3102/0034654314566989). Do multimedia and interactive storybook features help children? | Congruent multimedia showed benefits in comprehension and expressive vocabulary. Added interactivity could distract. Study heterogeneity limits conclusions by media type. Keep the new recall activity separate from playback. |
| [Höffler and Leutner, 2007](https://doi.org/10.1016/j.learninstruc.2007.09.013). When does instructional animation outperform static imagery? | Representational motion was more promising than decorative motion. Pooled contexts varied. Use comics for stable scenes and prioritize motion that explains change in future video work. |
| [Karpicke et al., 2014](https://www.sciencedirect.com/science/article/pii/S2211368114000655). Can elementary learners benefit from retrieval with guidance? | Unguided recall was difficult. Keep existing hints and feedback accessible during optional replay. Effects depend on guidance and materials. |
| [Zigterman, Simone and Bell, 2015](https://pubmed.ncbi.nlm.nih.gov/24805305/). Does within-session spacing improve delayed recall in children? | Spaced recall improved 30-minute word-pair retrieval in 7–11-year-olds. A 24-hour story review is a product choice and requires evaluation. |
| [Goossens et al., 2016](https://doi.org/10.1002/acp.3245). Do laboratory retrieval and spacing findings generalize to classroom vocabulary? | The multi-classroom study did not find the expected advantages. Measure delayed recall and transfer separately from immediate quiz scores and engagement. |
| [Zhang et al., 2022](https://doi.org/10.1145/3491102.3517479). How can AI support parent-child story dialogue? | StoryBuddy explored configurable adult involvement and guided interactions. Prototype evidence motivates keeping review in the educator or parent workspace. It does not establish longer-term learning gains. |
| [Sailer and Homner, 2020](https://doi.org/10.1007/s10648-019-09498-w). How does gamification affect learning? | Reported effects varied across cognitive, motivational and behavioral outcomes. Omit extra reward mechanics in this pass and evaluate comprehension directly. |

### Implemented and prioritized

1. **Recall practice.** The progress page uses the latest outcome per learner, story and prompt. A solved activity becomes eligible for revisiting after 24 hours. The section groups links by learner and story and respects the learner filter. The story opens on its existing activity step. No schema change, provider request or paid dependency. Replaying familiar questions is practice. A study of retention should use parallel questions and novel transfer scenarios.
2. **Mobile activity attempts.** The activity runner now creates a UUID with browser random bytes, including on plain HTTP over a local Wi-Fi connection. Existing request and deduplication contracts are preserved.
3. **Workflow reliability.** Ship the verified comic and visual-review fixes together with the native extension and the credential-safe workflow template. Prioritize live provider failure injection and render-stage resume verification before broader rework.
4. **Future experiments.** An objective-to-scene alignment check has higher priority than mid-story branching. It requires explicit objective identifiers through the planner, validated scene evidence and a rubric. Adaptive hints and misconception feedback need stable activity identifiers and a way to measure transfer. These are pending. Comprehensive prompt rewriting, broader academic coverage and child testing are pending.

### Verification

- Frontend tests 10/10, TypeScript and Vite production build passed.
- Backend tests 42/42. Four n8n fixture scripts passed, covering continuity, retry policy, quiz and callback handling, and visual evidence.
- Docker Desktop reported running, but the Linux engine named pipe was unavailable during the audit. Fresh deployment verification, provider-backed story generation, elapsed time, live inbox testing and measured learning outcomes remain open.

### Interactive scene replay

The completed-story reader offers one optional scene replay from Activities and Remember the Story. It uses a saved image and a matching practice clue when available. Older stories with scene images use a general observation prompt. Stories without saved scene images omit the replay. The feature needs no new database fields, provider calls or workflow nodes. Two focused scene-selection regressions and the full 12-test frontend suite passed, along with the production build.

### December 1 · Adaptive assessment and Urdu integration in progress

Verified a private source archive byte-for-byte, exported the active 102-node n8n workflow, and checked the PostgreSQL custom-format dump catalog. Backup directory: Desktop/storyspark-backups/before-adaptive-20261201-203130-099843. Published workflow nodes matched the Desktop export. PostgreSQL on port 5433, n8n on 5678, Piper on 5000 and video-service on 5001 were running. The project launcher serves the compiled frontend and FastAPI together on port 8000.

Implemented immutable assessment_evidence rows alongside activity_results in the same database transaction, using the existing story, attempt and position key. The server stores the question snapshot, choices submitted, hint usage and generation ID, and distinguishes transfer from post-story activities. No historical outcomes were backfilled. The reader now reveals the linked illustration after choosing and provides a clue on retry. The picture is scene evidence, not a generated alternate ending. Modified backend/app/models.py, backend/app/routers/learning.py and frontend/src/components/StoryQuiz.tsx.

Regression checks: 42 backend tests, 12 frontend tests, production build passed. Actual database table creation succeeded. The real site responded at http://127.0.0.1:8000/. The earlier QA login returned 401. Real English generation, Urdu generation and authenticated learning-session tests remain pending. Offline failure fixtures passed as part of the backend tests; live interruption and media recovery remain unverified.

The installed Piper neural voices are English. A real Urdu PCM WAV was synthesized through the bundled eSpeak NG runtime in the running Piper container (22050 Hz, 2.75 s). Full narration integration, pronunciation review, language propagation, RTL comic/video rendering and complete bilingual generation remain pending. Pre-assessment, backend-enforced delayed assessment, multi-objective alignment and assessment reporting also remain pending. No n8n nodes or existing database volumes were replaced in this pass.
Camera and assessment follow-up: preserved speaker tracking in model mode, used vertical position for single-subject narrator zooms, and kept action panels wide when no object box is available. Published the planner schema for two story decisions and three or four transfer scenarios. Backend accepts six activities and the reader counts independent and assisted transfer answers. Production build and quiz contract checks passed. The prior Picnic story completed after the scene-writer fix and a provider cooldown. Sofia browser tests persisted pre, post and transfer responses and enforced the delayed interval. Submitted Mina and the Blue Water Bowl from the live UI to verify the new workflow.
Mina follow-up: execution 1321 exhausted Groq tokens per minute and requested a 28.94-second pause. Installed n8n clamps built-in node waits at 5 seconds. Replaced planner retry with a dedicated Wait branch and bounded cooldown, configured an explicit 5000-token planner budget after execution 1323 returned a length-truncated structured response, and added automatic terminal-status refresh to the reader. Frontend tests/build passed. Webhook readiness was verified before the latest UI retry.
Mina retry 1325 completed through the production webhook. Renderer reported 3898 frames, 129.9 seconds of video and 272 seconds of rendering.
Mina quality review sampled 33 frames and inspected all five comic pages, five scene images, two intro pages and five activities. Key findings: bowl cut out in narrow crops, cracked-to-intact continuity gap, animal access in a bottle-based transfer activity, repeated placement decisions, visible generated lettering. Updated locator and crop fallback for learning and cause/effect panels and strengthened planner, comic and image prompts. Reviewed assets predate these prompt changes.
Asha and the Red Seed Tray: live execution 1326 completed on first attempt. All 3553 frames decoded at 30 fps (118.4 s). Reviewed 30 frame samples and all five comic pages, five scene images and two intro pages. Saved activities: two story questions, three transfer scenarios. Prop deforms or duplicates in the source art and caption crops still hide details. Strengthened object singularity and visible-action prompts and extended full-scene fallback to dialogue-bearing instructional panels. Latest edits passed code syntax and workflow fixtures. Asha predates these follow-up edits.
Zara 1329: scene 2 asked the image model to open a chip bag and discard it in the same still. Its requests also advertised unrelated recurring props, and late redraw instructions truncated the intended action. Published a single-instant scene instruction, relevance-based recurring prop selection, and a reusable compact redraw brief with priority for the intended action. Verified published graph and webhook and passed workflow regression checks. The website rejected the live retry because the account had reached its rolling daily generation limit. End-to-end success remains unverified.


### December 2 · Veloura node audit

Published graph audited with retained execution shapes. See N8N_WORKFLOW_RELIABILITY_AUDIT.md. Five node contract fixes published after backup. Five local regression scripts passed. Live account quota blocked the first new draft from dispatch. Durable resume after terminal failure and representative post-change live executions are pending.

Native Validation2 parsing and optional fact-check cooldown correction published after backup. Six workflow checks and 42 backend tests passed. App and n8n health, Piper health and renderer TCP verified.
Authenticated website smoke checks passed for Luna (7–11) video loading and Asha (5–7) comic loading. These are preexisting stories. New provider-backed tests remain blocked by the tested account quota.
Mehar account live rerun: Nora and the Park Cleanup (ages 5–7), execution 1331, completed and persisted five comic pages, five scene images, two intros, one 1080p video and five activities. Browser loaded the video and comic and opened activities. All 3530 frames decoded, 30 sampled. Key action crops show the wrapper and bin. Scene 3 contains a duplicate squirrel and the reader labels some illustrations as needing visual review. A transfer question does not establish whether a plastic cup is recyclable. A fresh 7–11 generation test remains separate.

### December 3 · Sana review and Veloura update

Sana and the Paper Bridge completed in execution 1338 after 734 seconds. All seven stored stages completed. The live reader loaded its 1920 × 1080, 129.93-second video and first activity. Reviewed saved video samples, five scene images, five comic pages, two introductions and five activities. The output shows an unclear paper orientation, repeated figures on the character cards, plain backgrounds where the classroom should be visible, and repeated transfer questions. The audit records specific examples.

Published the scoped workflow update after backup. Verified the live graph and Desktop export matched. The 104-node graph has 115 links and 52 compilable Code nodes. Six existing workflow checks passed. New website test submitted as Tara and the Missing Marker, ages 5–7, n8n execution 1339.

Tara and the Missing Marker completed after recovery from execution 1339. A host-length pause during rendering triggered a stale-job error even though Render Video later returned HTTP 200. Replayed the 13 original files through the authenticated callbacks. Database completion and all seven stage checkpoints were verified. Reviewed all pages and scenes, five questions and 34 video samples. Single-portrait cards and classroom continuity improved. The final image still has an extra figure and the activity set has one weak transfer example. Retrieved assets were reviewed directly after browser access was interrupted.

Published the wardrobe prompt and quota-aware visual review update. Confirmed identical Desktop and live workflow and custom operation. Added a bounded reconnection grace window for active video renders. The 44 backend tests and six workflow checks passed. Backend and protected webhook health verified after restart. A fresh generation with the final quota and render-grace changes has not been verified.

The final Story Planner prompt also keeps transfer assessment on the stated objective and avoids guaranteed rewards, safety outcomes or other people's responses.

### December 3 · Lina live regression and follow-up

Lina and the Paper Pinwheel was generated from the signed-in StorySpark account using the live workflow. Execution 1341 finished on its first attempt in 17 minutes 26 seconds. All seven checkpoints, 13 media assets and five questions were verified. The rendered video contains 3,874 frames with AAC audio. All frames decoded and 33 were visually sampled. Two scenes exhausted visual review. The character outfits, two-person cast and main prop passed the review. The report records a camera crop, bench continuity, and a science question that changed the condition it was meant to observe.

Deployed general content and framing corrections to Veloura and the Desktop project. Six workflow checks, 44 backend tests and targeted revision fixtures passed. The website and webhook responded after publication. Lina's saved content predates the follow-up changes. Real reader playback for Lina was unverified because browser control stopped responding. Follow-up workflow changes have been fixture-tested.

### December 3 · Final live story and release verification

Dev and the Blue Toy Car completed on the first attempt in 19 minutes 30 seconds, execution 1342. The authenticated reader API returned all 13 media assets, a seekable video response and the comic PDF. Reviewed all page images, five activities and 32 video samples. The cast and outfits stayed consistent. The ramp geometry, trial staging and one transfer item needed correction. Four scenes lacked a completed visual check.

Published the prop, lesson and paired-review improvements. Live workflow and native operations match the Desktop copy. Six workflow checks, 44 backend tests, targeted fixtures and a Docker composition check passed. Existing Dev media still reflects the workflow version used for its generation. Browser playback and a subsequent provider-backed generation using the final fixes remain unverified.


## December 3 live tower test

The published Veloura workflow and Desktop project include the positive redraw prompts, bounded planner recovery, narrow scene JSON repair, and visual evidence in the scene fact-check request. All six workflow regression scripts passed. The live tower test found false positives in visual review and a Cloudflare HTTP 429 on its final attempt. The story did not reach media delivery. See *Live tower stability regression* in `N8N_WORKFLOW_RELIABILITY_AUDIT.md` for execution IDs, timings, and confirmed causes.


## December 3 image-provider recovery

The updated live Veloura workflow sends pending scene images to the existing alternate Cloudflare connection on a verified quota refusal or an exhausted bounded temporary retry. The Desktop export and native node files match the deployed release. The website generated Milo and the Yellow Book Cart in 16 min 20 sec as a preview. Video playback, comic navigation, and all five activities were verified. The closing illustration includes duplicate props, and scene 3 remains flagged for visual review. See *Cloudflare scene image recovery and Milo website test* in `N8N_WORKFLOW_RELIABILITY_AUDIT.md`.

## December 4 · Integrated Admin Portal

The existing React, FastAPI and PostgreSQL application now includes an eight-section portal at `/admin`. Overview and analytics use saved users, stories, generation jobs, assets and recorded activity results. AI monitoring and notifications use stored n8n callbacks and categorized failures. Story management supports read-only inspection of objectives, characters, scenes and protected media. See [Admin Portal guide](docs/ADMIN_PORTAL.md) for the source-file inventory, metric definitions, startup commands and first-administrator authorization.

The additive PostgreSQL migration adds account role, enabled state, session version, last sign-in and the administrative audit table. API authorization checks the database role on each request. Account status changes are protected by CSRF validation, revoke sessions and write an audit entry. The existing workflow export, provider configuration and Docker services were reused.

The production frontend build, 12 frontend checks and 44 backend/workflow checks passed. An isolated schema in the existing PostgreSQL service verified legacy migration, CLI promotion, role separation, CSRF, protected media range requests, account activation/deactivation, session revocation, filters and data aggregation. Registration and OTP verification passed with a local test email transport. Browser checks exercised all eight pages, search, status dialogs, settings, logout and regular-user denial at desktop and mobile widths.

Installed in the main Desktop project and restarted the web server after verifying the generation queue was clear. Row counts for users, stories and jobs were consistent before and after restart. Live dashboard totals matched independent PostgreSQL queries. FastAPI and the configured n8n readiness endpoint responded, and an anonymous admin API request returned HTTP 401. Production administrator authorization remains a local operator step.


### Live reader regression and monitoring

A signed-in regular account was denied access to the deployed admin user-management page. The same account opened existing Milo illustrations and navigated the saved comic. Its saved 1080p video played in the live browser. The live admin story query returned the video, comic pages and scene images.

The live story builder submitted Nia and the Paper Bridge for ages 7–11. n8n execution 1359 reached the image review after planning, character generation and scene scripting. It stopped in Verify All Scenes Generated after 6 minutes 16 seconds. The images did not reliably show the blocks resting on the correct paper bridges. No new video or comic was produced. The reader showed the workflow failure and retry action. The admin failure mapper now identifies Scene Images and the known failing node even if a late script callback left the stored current stage at Script. The corrected mapping passed the PostgreSQL HTTP regression and was verified with the real failed record after deployment.

Validation boundaries are live reader playback, live database and readiness queries, and isolated administrator role and account writes against the existing PostgreSQL service. Live external OTP delivery was not exercised. The last fresh story did not pass the visual review, so fresh media delivery remains unverified for this release.

## December 4 · Administrator email verification and password settings

Administrators now enter a separate expiring email code after a valid password before receiving a session. The code is bound to the sign-in browser. The account owner can set an initial password using the existing password-reset email flow. Admin Settings adds an authenticated password-change form. Changes revoke existing sessions and write an audit entry. The release uses the existing user, OTP and audit tables.

Verified the browser challenge and Admin Settings. PostgreSQL HTTP tests passed for invitation setup, old cookie rejection, missing challenge rejection, rate limits, code expiry and replay, account password changes, audit entries, session revocation, and regular account registration and sign-in. The production frontend build, 12 frontend tests and 44 backend and workflow tests passed. The update is installed in the Desktop project. The requested administrator was provisioned with mailbox verification pending. Live SMTP configuration is present. Browser and HTTP email tests used an isolated transport, so inbox delivery awaits the account owner's initial setup.

## December 4 · Administrator landing and per-user reporting

Administrator verification now opens the admin overview from both sign-in pages. The learner workspace also exposes an Administration shortcut in its mobile header. User profiles show separate story and generation-request totals, with links to all stories and all requests scoped to the selected account.

The production build, 12 frontend tests and the isolated PostgreSQL admin HTTP suite passed. Verified on the live website that the signed-in administrator opening the general login route lands on the admin overview. The live user table displayed seven account rows with email addresses and completed-story counts. Opened one account to confirm the individual totals and account-scoped generation history. Cloud email verification behavior and regular learner routing were preserved.

## December 4 · Local facial animation

### Inspection and baseline

Verified the published 105-node Veloura workflow, its existing crop and speaker metadata, Piper WAV output, the bind-mounted FastAPI renderer, saved assets, and frontend playback. The Ryzen 5 7430U system has 8 GiB installed, with eight logical CPUs and 4.31 GiB available to Docker. Recent 1080p render logs show 235–419 seconds for representative 107–130 second videos.

### Implementation

Added optional CPU-only facial animation. It uses Rhubarb on the prepared per-speaker PCM clip and reuses that clip's exact timeline offset. The renderer requires exact dialogue and panel matching, a visible speaker, and a validated face. It uses approved image-specific rigs when available and attempts low-cost geometry detection on other suitable illustrated faces. It prepares and caches small patches, restores the source after each crop, and falls back to the original rendering for unsupported poses and tool failures. No video encoding, frame-rate, audio mixing, worker count, database, n8n prompt, or player changes were required.

Changed `video-service/server.py`, `video-service/Dockerfile`, and `.gitignore`. Added `face_rig.py`, `facial_animation.py`, `face-rigs.json`, `install_rhubarb.py`, and `test_facial_animation.py` in `video-service`. Rhubarb 1.14.0 is a pinned local Linux binary with a checked archive SHA-256. Installation is scoped to the renderer. Use `facial_animation: false` in render options for an unanimated comparison. `/health` reports the binary's availability, render logs report preparation and coverage, and `X-Animated-Beats` confirms the number of prepared beats on a completed request.


### Matched fox render verification

Ran `python -B -m unittest -q test_facial_animation` in the renderer. Eight checks passed, covering exact speaker selection, panel/dialogue matching, clip-relative and batched sample timing, invalid poses/overlap, projected masks, source restoration, tool fallback and temporary-file cleanup. Exercised the staged renderer with original art and the verified line “What a bright day!” from the saved Finn and Ruby comic. Recreated the isolated line in local Piper and added a separate plosive-focused test line. The original WAV was unavailable. Two suitable beats animated and the angled, unverified speaking pose stayed static. Visually checked the closed, narrow, wide, and resting mouth forms and the blink. Both 1080p comparison MP4s have 427 frames at 30 fps, 14.233 seconds and identical AAC audio.

| Mode | Wall time | CPU time | Sampled peak process-tree PSS |
|---|---:|---:|---:|
| Baseline 1 | 20.157 s | 104.041 CPU-s | 1234.01 MiB |
| Animated 1 | 36.040 s | 140.954 CPU-s | 1350.03 MiB |
| Animated 2 | 26.369 s | 108.997 CPU-s | 1230.60 MiB |
| Baseline 2 | 12.784 s | 69.949 CPU-s | 1210.46 MiB |

The short A/B varied with machine load and did not meet a 5–10% relative overhead target. Speech cue preparation took 8.315–8.822 seconds for both lines together. The final deployment caps cue preparation per render and splits longer dialogue into bounded batches, so a slow group leaves unrelated shots available. These short-video comparisons do not establish overhead for a complete generation. CPU and PSS are process-tree measurements. Reviewed samples and clips are under the workspace output directory. Deployment verified an idle job queue, a timestamped backup, local Rhubarb availability, and the renderer health route. A real website test is in progress as n8n execution 1361.

### Live website and renderer verification

Submitted two new stories using the real StorySpark frontend, existing PostgreSQL and Veloura. Maya and the Blue Return Box stopped before the renderer in execution 1361. Cloudflare returned HTTP 400 in `Generate Final Scene (1 ref)`. The animation code did not run during that execution.

Riya and Ben Return a Book completed in execution 1363 in 18 minutes 39 seconds. The persisted job had every stage completed and 13 media assets, including a video, five comic pages, two character introductions and five scene images. Verified the 1080p MP4 playing in the learner view, a comic page loading, the learning activity entry point, and playback of an existing story. The new story carried an existing visual-review Preview warning. The renderer took 366 seconds for the 3,567-frame, 118.9-second video. Peak sampled renderer-container memory was 1.71 GiB. This run preceded the final face-contour refinement. Its nine candidate dialogue beats retained the original artwork and optional preparation took 2.28 seconds.

Refined geometry detection to accept a complete outlined or tooth-filled mouth and reject fragments. Added counters for unconfirmed speakers and faces, invalid masks, and speech recognition failures. Nine renderer tests passed after deployment, including the new contour test. All 44 existing backend and workflow regression tests passed. In the matched fox comparison, identical camera operations at wide and zoomed positions changed zero pixels outside the projected facial masks before encoding.

The live renderer now prefers the pinned recognizer on Docker's local filesystem. The Windows bind-mounted copy reached the 15-second timeout on both replay attempts. The Dockerfile installs the verified dependency at the preferred location for future image builds.

Replayed two Ben dialogue beats over actual artwork from execution 1363 with a verified head position and local Piper clips. Both animated with automatically prepared patches. `X-Animated-Beats` returned 2, preparation took 9.747 seconds, and the render request took 18.877 seconds. FFprobe verified H.264 at 1920×1080, 30 fps, 124 frames, and AAC audio. Sampled frames showed Ben's mouth opening and returning to its original appearance while Riya remained static and the camera advanced. The MP4 and contact sheet are in `output/facial-animation` in the Codex workspace. This was a targeted replay against the live renderer using the saved art, with head hints supplied for the replay.

Head movement was omitted because these single-layer illustrations lack clean background pixels behind the face. The mouth and eyelids are the only animated regions. Speech cues currently target supported English dialogue. Unsupported languages, obscured or unconfirmed faces, and missing or late recognizer output retain the original video path. Full-story timing with active facial animation has not been measured against a matched baseline.



## December 4, 2026 · AI provider and quota audit

### Scope and current architecture

Read the Desktop StorySpark project, including the frontend story builder, FastAPI idea and dispatch paths, PostgreSQL-backed generation jobs and callbacks, Docker service layout, renderer, the current Veloura export and all three historical workflow export backups. Queried the running n8n database in read-only mode for the published workflow, credential types, and saved execution metadata. Published Veloura has 105 nodes, one disabled, and its editor version matched the published version. Checked the custom operation files against the installed versions. Reviewed 29 retained execution records and inspected saved payloads for eight selected runs. Two of the three successful records inspected were short failure-reporting paths. Execution 1299 was a completed story. Execution 1363 was recorded separately in the previous project entry and was unavailable in the retained Veloura SQLite sample. Provider dashboards, actual quota balances, and secret values were outside this audit. There were no new API requests, test stories, paid services, or changes to application code, configuration, credentials, or the published workflow.

Story creation enters FastAPI and the existing PostgreSQL dispatch queue, which defaults to one active n8n story. Veloura plans the lesson, builds the character bible, and generates reference images. It expands and validates scenes, then joins image generation and review with narration and local Piper audio. Comic planning and QA feed the positioning, cropping, captions and page pipelines. The workflow assembles quiz activities from plan and scene data and passes media to the local renderer, then sends results through existing idempotent FastAPI callbacks. Stage recovery should continue to use the same job identity.

Two Gemini credentials exist in n8n. The two `gemini-3.5-flash-lite` nodes in the inactive FYPP workflow attach to a scene chain and a structured-output parser. Published Veloura and the four Desktop export snapshots contain no Gemini branch. Credential presence alone does not demonstrate a working fallback. Keep the inactive workflow available. Google’s Gemini Developer API terms restrict use in applications directed toward or likely to be accessed by people under 18, and unpaid input and output may be reviewed. The child-facing product should use a provider whose terms permit this use. A separate adult-only synthetic benchmark could use Gemini if its applicable terms permit that benchmark. [Gemini API terms](https://aistudio.google.com/docs/terms#age-requirements)

### Exact Groq inventory and proposed routing

The table separates API requests from local stages. G120 and G20 are Groq `openai/gpt-oss-120b` and `openai/gpt-oss-20b`. Q27 is Groq `qwen/qwen3.8-27b`. CF120, CF20 and CFGemma are Workers AI `@cf/openai/gpt-oss-120b`, `@cf/openai/gpt-oss-20b` and `@cf/google/gemma-4-26b-a4b-it`. Cloudflare alternatives require a fixture pass and an image-budget check before routing traffic. The ranges below are planning estimates for provider-counted input plus output, with illustrative model-dependent vision costs. Output caps are configuration values, not measured consumption.

| Stage and exact node(s) | Current contract and call path | Estimated clean calls and tokens per five-scene story | Proposed path and expected quality |
|---|---|---:|---|
| `Story Planner` → `Validation` | G120 HTTP, strict JSON schema with 5,000 output cap, lesson facts, scenes, recurring props, decisions, transfer scenarios. Bounded repair/cooldown branch. | 1, about 4–6k | Keep G120. Qualify CF120 separately against the exact schema and semantic checks before allowing failover. Keep the educational and story-planning quality baseline. |
| `Basic LLM Chain1` + `Groq Chat Model1` → `Validation1` | G120 structured character bible with persistent IDs, age, wardrobe and physical attributes. Bounded recovery loop on the chain. | 1, about 2–4k | Keep G120, CF120 after fixture pass. Evaluate visual identity and Urdu/English together. |
| `Basic LLM Chain` + `Groq Chat Model2` → `Validation2` | G120 expands the story into the planned order with locked scene IDs, dialogue, action, image instructions and evidence. Model node config has a 16,000 output cap. | 1, about 4–8k, with larger outliers possible | Keep G120, CF120 for qualified overflow. Measure actual lengths and tighten the overlarge cap only after testing all supported story sizes. |
| `Validation2` (`CUSTOM.velouraGroq`) | Also makes a separate G120 call for facts, continuity, limited scene corrections, three-choice decisions and transfer fixes. JSON object, up to 3,000 output tokens, up to two attempts. | 1, about 3–5k | Keep G120, CF120 after testing error and safety fixtures. Preserve constrained edits and fact checks. |
| `Build Request` → `HTTP Request` → `Validation3` | G120 narration generation. Validates per-scene narration and lengths, can feed revision back. Three independently billed completions were retained in each sampled run that reached the stage. HTTP node has up to four tries with 15-second waits. | 3 budgeting calls, about 8.0–8.6k observed for their combined usage | Pilot a single validated narration chunk on G20, then expand. CF20 overflow can reuse the validated contract. Speech clarity, Urdu fluency and timing are promotion checks. Keep G120 if the fixture degrades. |
| `Emotion & Voice Planner` + `Groq Chat Model3` → `Validate Emotion Plan` | G120 voice and delivery choices with validated scene mapping before the Piper voice director. | 1, about 1–2k | Pilot G20 with CF20 overflow. Low expected quality risk for the bounded JSON if actual WAV timing and all voice IDs are preserved. |
| `Check Pictures` (`CUSTOM.velouraGroq`) | Q27 image review with at most two scenes per request, resized images, evidence, required props, counts and continuity. Up to two redraws per scene, single-image recovery, 12 pause loops and a 210-second total cooldown budget. | 3 clean calls for five scenes, about 5–10k estimated | Keep Q27 at first. Shadow CFGemma on approved saved images and qualified difficult cases. Preserve the difference between disproven, unverified and confirmed evidence. |
| `Build Comic Planner Request` → `Comic Panel Planner`, `Groq Recovery - comic planner`, `Panel JSON Validation` | G120 maps scene facts to panels, speaker IDs, captions and dialogue. Output cap 7,000. Recovery admits up to three retries and has its own wait node. | 1, measured 5.9–6.8k in two retained responses | Keep G120, use CF120 only after panel structure and text/scene correspondence pass. Avoid treating a truncated or restructured comic as valid. |
| `Story QA Check` (`CUSTOM.velouraGroq`) | G120 independently checks comic and scene statements, topic coverage and contradictions. It can return to comic planning. Up to 2,500 output tokens. The existing node can eventually force-pass after its bounded loops. | 1 clean call, about 2–4k | Keep G120 or validated CF120. Cache by scene/comic digest. Preserve factual review. Give a missing or forced review an explicit status. |
| `Build Scene Locator Requests` → `Locate Characters (Groq Vision)1` / `Pause for Groq` | Q27 sends one scene at a time to locate visible characters and props for panels/camera. Local retry state can make up to 12 rate-limit rounds and three bad-answer retries. | 5 clean calls, 9,369 measured tokens across five successful requests in run 1299 | Keep Q27, qualify CFGemma coordinate outputs against annotated scenes. Cached coordinates must match image digest, dimensions and transform. |
| `Build Speaker Locator Requests` → `Locate Speakers (Groq Vision)1` | Q27 groups up to three panel images where geometry is required. It generates a real small Groq request for a page with no eligible crops. Up to six attempts per item within the operation’s time budget. | 5 page requests in 1299, all tiny, 100 tokens total. Real image chunks vary with the panels. | Replace the dummy calls with equivalent local passthrough in the first implementation phase. Keep Q27 for real crops and qualify CFGemma for those cases. This removes requests without changing visual output. |
| `Add Opening Pages` (`CUSTOM.velouraGroq`) | G20 writes the hook and named character introductions in JSON, with two attempts plus the existing local fallback. The prompt has an age 7–11 default even when younger audiences may be selected. | 1, about 0.6–1.5k | Keep G20 and local template fallback. Consider CF20 only if fixture quality and image budget justify it. Check age and language fidelity in fixtures. |
| `Build Story Quiz` / `Validate Story Quiz` | Local normalization and validation of story decisions and plan transfer questions. Source quality comes from the planner and scene fact check. | 0 additional calls | Keep local. Retain objective, answer and consequence checks. |
| `Groq Chat Model` | G120 credential is present. The published language-model node has no outgoing connection. | 0 | Leave disconnected. |
| `Generate Character Reference Image1`, `Generate Final Scene (1 ref)`, `(2 refs)`, `(3 refs)`, `Recover Scene Images`, `Generate Adventure Image1` | Workers AI FLUX.1 Schnell for character art and FLUX.2 Klein 4B for scenes and optional adventure image. Scene generator checks 1–3 JPEG references and 1024×1024 output. | Roughly 7–9 image calls before redraws on a five-scene run with cover and 1–3 characters | Keep on existing image routes. Separate quota, bad-input and capacity errors. Plan local cover fallback only if the existing contract allows it. Preserve reference consistency and evidence review. |
| Piper voice directors, TTS, renderer and persistence | Local Piper creates audio, local renderer composes video, existing app stores media and quiz/progress. | 0 Groq or Whisper calls | Keep local. |

`/api` idea and direction requests in `backend/app/routers/ideas.py` separately use G20 by default when its backend key is configured, with local suggestions available. Include these interactions in the same G20 capacity budget when the linked Groq organization is shared. The exact model for those requests is configurable. Live credential configuration uses Groq API and Header Auth references. Credential record counts and key rotations do not establish separate quota. Common known token patterns were absent in the inspected export node parameters. Scope the project and organization in the Groq Console before assigning budget buckets. [Groq project limits](https://console.groq.com/docs/projects)

### Measured usage and capacity estimates

| Saved execution | Measured, de-duplicated by response ID | Limitation |
|---|---|---|
| 1299, finished story | 14 visible successful responses, 24,634 total tokens. G120 narration 3 / 8,330 tokens and comic 1 / 6,835. Q27 scene locator 5 / 9,369 and dummy speaker locator 5 / 100. | Some chains and custom calls discard original usage. Eleven locator node passes included repeated results. Neither the node pass count nor 14 is the complete billable request count. |
| 1359, stopped at visual review | G120 plan 4,343 plus three narration responses 8,270, totaling 12,613 from four responses. Eight visual-review passes and five waits. | Internal vision requests and rejected calls were not fully recorded. |
| 1361, stopped at image generation | One successful G120 plan, 4,201 tokens. The Story Planner's saved error output recorded a separate 400 before recovery. The eventual failure was a different 400 in Cloudflare scene generation. | These are separate endpoints/failures. Neither establishes a Groq quota failure. |

Baseline assumes five scenes, three narration calls, one pass through each text stage, two-image visual-review batching, one locator request per scene, and the five small speaker-page requests seen in 1299. Nominal distribution is **10 G120, 1 G20 and 13 Q27 requests** per story. Legitimate speaker image batches, a different scene count, idea suggestions, retries, redraws, model chunking and optional skipped stages change the total. The token range is an engineering estimate, rounded outward from measured values and code contracts. It counts neither Cloudflare image Neurons nor local Piper/FFmpeg work.

| Full stories | G120 calls | G20 calls | Q27 calls | Total Groq calls | Estimated combined tokens before retries |
|---:|---:|---:|---:|---:|---:|
| 1 | 10 | 1 | 13 | 24 | 45–70k |
| 5 | 50 | 5 | 65 | 120 | 225–350k |
| 10 | 100 | 10 | 130 | 240 | 450–700k |

At the reported December 14 limits, ten unchanged stories spend the full G120 request-day and exceed Q27's 100 RPD before retries. Q27 is request-limited to seven nominal stories per day at 13 calls apiece. If the currently published 200k TPD remains, a 30–40k G120 story also implies roughly five to six stories per day by tokens before any reserve. Repeated 429s or draw loops can reduce that. Two concurrent plan requests around the measured 4.2k each already exceed an 8k TPM working budget if both land in the same minute; five and ten overlapping plans could create about 21k and 42k demand in that window. The current one-story dispatcher is the sensible laptop setting. Inside a story, distinct branches still need shared quota accounting. A separate manual n8n run can also consume the same project capacity.

Removing five dummy requests and moving verified narration plus voice routing to G20 gives an illustrative clean target of 6 G120, 5 G20 and 8 Q27 per story, before real speaker crops and retries. This makes ten stories 60/50/80 calls. Token and media limits still govern, and Q27 request headroom can be small once real crops are included. This forecast has not been measured.

### Current official provider comparison

Requests count calls irrespective of response size. Tokens measure provider-specific encoded input and output and may include image or reasoning work, depending on the service. Context length is the maximum per request. Cloudflare Neurons are weighted compute/billing units, with a different conversion for each model and modality. A requests-per-minute number cannot be compared to a Neuron allocation as if they were interchangeable.

| Provider | Limits, resets and cost | StorySpark fit |
|---|---|---|
| Groq | Public limits currently show 30 RPM, 1,000 RPD, 8k TPM and 200k TPD for G120/G20/Q27, with organization/project-specific exceptions. Adopt the owner's December 14 expectation of 10 RPM/100 RPD as a planning assumption until the dated notice or account Limits page is verified. Read Groq reset headers. Whisper's current published 20 RPM, 2k RPD and 7,200/28,800 hourly/daily audio seconds do not affect this pipeline. | Existing fast path, proven prompts and strict JSON support. GPT-OSS and Q27 have roughly 131k context. Q27 is marked Preview. Published paid G120 is $0.33 input/$0.71 output per million tokens. [Limits](https://console.groq.com/docs/rate-limits) · [Org Limits](https://console.groq.com/settings/limits) · [Models](https://console.groq.com/docs/models) · [Structured output](https://console.groq.com/docs/structured-outputs) |
| Cloudflare Workers AI | 10,000 shared Neurons/day per account, reset 00:00 UTC (05:00 PKT), 300 RPM default text and 720 RPM default text-to-image. Some paid models have separate lower per-model RPM. Beyond the included quota requires Workers Paid and $0.011/1,000 Neurons. Use actual `usage` and Workers AI dashboard where available. | Existing image integration. CF120 is a 128k same-family text fallback candidate; CFGemma has 256k context and vision. Standard inference has documented limited retention and no model training. Validate each target response dialect and schema support. Shared Neurons expose the image pipeline to text failover consumption. [Limits](https://developers.cloudflare.com/workers-ai/platform/limits/) · [Pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Data use](https://developers.cloudflare.com/workers-ai/platform/data-usage/) · [CF120](https://developers.cloudflare.com/workers-ai/models/gpt-oss-120b/) · [CFGemma](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/) |
| Gemini Developer API | 3.5 Flash-Lite and 3.8 Flash list free standard inputs/outputs. Actual RPM, RPD and input TPM for these models come from the selected AI Studio project. RPD resets at midnight Pacific (13:00 PKT in December). Flash-Lite lists $0.30/$2.50 per million paid input/output tokens. | Long-context schema-aware multimodal candidates for a separately eligible adult benchmark. Both list roughly 1M input context. Current age terms rule out the child-facing integration. [Limits](https://aistudio.google.com/docs/rate-limits) · [Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) · [Flash](https://aistudio.google.com/docs/models/gemini-3.8-flash) · [Structured output](https://aistudio.google.com/docs/structured-output) · [Terms](https://aistudio.google.com/docs/terms#age-requirements) |
| OpenRouter | `:free` models share 20 RPM and 50 RPD at no purchase. Failed attempts count. The higher 1,000 RPD requires the published purchase threshold and is excluded from the baseline. No single upstream TPM applies. Verify free counter/reset from key/account metadata and upstream errors. | OpenAI-compatible. `google/gemma-4-26b-a4b-it:free` lists 262k context and multimodal structured output. Use a pinned approved endpoint and compatible policy if a tertiary route is needed. Free upstream availability varies. [Limits](https://openrouter.ai/docs/api_reference/limits) · [Model](https://openrouter.ai/google/gemma-4-26b-a4b-it:free) · [Pricing](https://openrouter.ai/pricing) |
| SambaNova Cloud | Free `gpt-oss-120b` and `gemma-4-31B-it` each list 20 RPM, 20 RPD, 200k TPD. Daily reset time should come from response headers. Docs describe all current SambaCloud models as Preview for evaluation. Verify signup/payment activation requirements in Cloud Console. | OpenAI-style integration for fixture comparison only. At 6 G120 calls per story, 20 RPD covers at most three plans through the full high-quality route with no retries. [Limits](https://docs.sambanova.ai/docs/en/models/rate-limits) · [Plans](https://cloud.sambanova.ai/plans) · [Pricing](https://cloud.sambanova.ai/pricing) |
| Cerebras | $5 trial expires in 30 days. GPT-OSS-120B has 5 RPM, 30k uncached/90k total TPM and 1M tokens per day. Trial Qwen3.8 27B lists 300 RPM, 150k uncached/750k temporarily higher total TPM, no daily token cap but trial credit limit and two images/10 MiB per request. Organization console and response headers govern resets. | OpenAI-compatible, fast inference candidate for a time-boxed benchmark. Three-crop speaker bundles would need splitting. Trial does not provide recurring capacity. [Limits](https://inference-docs.cerebras.ai/support/rate-limits) · [Pricing](https://www.cerebras.ai/pricing) |

Other candidates screened include GitHub Models, whose API is retired, and Mistral’s present Free plan, which does not allow API inference. Neither supplies dependable free overflow. Groq lists the two GPT-OSS models at about 500 and 1,000 generated tokens per second, respectively. These catalog values exclude the StorySpark queue, network, retries and downstream rendering. No latency, educational output quality, structured-output pass-rate or availability ranking was measured across providers. Proposed integration and quality rankings are based on capabilities and fit with the actual data contracts. [GitHub Models](https://docs.github.com/en/github-models) · [Mistral limits](https://docs.mistral.ai/admin/billing-usage/usage-limits)

At published Cloudflare rates, one copy of the measured 4,201-token planner request on CF120 would cost about **190 Neurons** and the 6,835-token comic plan about **371 Neurons**. Five Klein scene output images at 1024×1024 are about **521 Neurons for output tiles alone** before references, reference generation, cover or redraws. A 1024×1024 input image is about 21.5 Neurons under Klein’s input-tile rate. Dashboard measurements can differ from a clean-run estimate because exact input sizes, rounding, retries, and other requests share the account budget. Ten stories could use over 5,200 Neurons on those five primary output images alone. Preserve media capacity by reserving image budget first and routing only selected text or vision overflow to Workers AI. [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)

### Implementation proposal and approval gates

**Recommended** is Groq as the primary text provider, Groq G20 for validated simpler stages, and Cloudflare as selective overflow after tests. Keep paid providers and child-facing Gemini disabled for this proposal. The existing n8n DAG, stage contracts, job IDs, Cloudflare image settings and local media pipeline remain the integration points. Finish each step and wait for approval before the next.

1. **Verify account limits and back up.** Owner opens Groq Console → Organization Limits and Project Limits for the three model IDs, and Cloudflare → Workers AI → Usage/Pricing for the account used by the image routes. The owner needs a role that can inspect limits and usage. Record RPM, RPD, TPM, TPD/reset and available Neurons, plus the announced limits from the notice if available. Share numbers only. After approval, Codex exports the published Veloura workflow and backs up custom modules before editing, verifies the backup hashes, then stages a disabled test copy with no production webhook. Keep exports private if they contain instance metadata or inline headers. [Groq Limits](https://console.groq.com/settings/limits) · [Cloudflare dashboard](https://dash.cloudflare.com/?to=/:account/workers-ai) · [n8n CLI](https://docs.n8n.io/hosting/cli-commands/)
2. **Measure and remove avoidable calls.** Codex adds sanitized counters at the transport boundary, uses existing credential references, and replaces only no-work speaker dummy requests with the existing empty-result shape. Count attempts, successful completions, model IDs, status, latency, usage, retry and qualification outcomes by stage. In n8n, owner can inspect sanitized executions with project Viewer or equivalent access. Use exported outputs to compare comic captions, camera positions and video inputs before and after. Success means one fewer request on every page with no eligible crop and identical downstream data for those pages. No new credential is required.
3. **Install a single rate limiter and test it in the staged workflow.** Codex uses one internal n8n sub-workflow with Execute Sub-workflow and explicit eligible provider routes. Use existing PostgreSQL for an atomic limiter and short-lived stage reservations if approved, with least-privilege access only to its own tables. Set quotas per provider, authorized account/org/project and model, and media Neurons per account. Set text/image concurrency to one per model initially, keep one dispatched story, and leave 20–25% starting capacity for uncertain estimates and retries. Exclusive large requests can consume more than the soft budget only if they fit the hard window. If multiple callers share a quota, route them through the limiter or keep caller headroom and reconcile using provider headers. A sliding window blocks local bursts, while provider resets and Retry-After refine the estimates. Distinguish short cooldowns from daily/credit exhaustion. Pause with an n8n Wait node or try one prequalified fallback. Allow at most one same-provider transient retry for a request before fallback, with jitter and a deadline. Handle invalid schema with local validation and bounded repair, handle authorization/model/bad-request errors by diagnosis, and do not reissue an unchanged permanent 4xx. Store validated stages by `(job_id, stage, item_id, input_digest, schema_version)` and use a lease to prevent duplicate attempts. Unknown provider outcomes after timeout can still duplicate billable work if replayed. Bound such replays, check saved success first, and commit callbacks once. Codex tests simultaneous claims, simulated minute and day limits, short/long 429, timeout, duplicate resume and partial success using fixtures first. [n8n sub-workflows](https://docs.n8n.io/flow-logic/subworkflows/)
4. **Qualify Cloudflare overflow.** Owner uses the existing account or creates a token under Workers AI → Use REST API with Workers AI Read/Edit scoped to that account. Enter it only in n8n Credentials as Header Auth (`Authorization`, `Bearer <token>`), with a credential editor role. Codex configures POST `https://api.cloudflare.com/client/v4/accounts/<account-id>/ai/v1/chat/completions` for the supported text routes using the explicit model ID and n8n Header Auth. For vision, use the documented model input at POST `https://api.cloudflare.com/client/v4/accounts/<account-id>/ai/run/@cf/google/gemma-4-26b-a4b-it` if testing confirms the expected multipart or image-message contract. Preserve binary references. Compare normalized status, usage and results on approved scenes and deliberately difficult inputs. Reserve the estimated Neurons for pending image work first. Permit the fallback only if the remaining budget covers it. Validate schema, same story/scene/character identifiers, exact speaker/coordinate mapping, evidence quality and no child identifiers sent in inputs. The owner can verify bill/usage with an account usage-viewer role. [Cloudflare credential setup](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) · [n8n HTTP credentials](https://docs.n8n.io/integrations/builtin/credentials/httprequest/)
5. **Pilot cheaper nodes, then promote incrementally.** Codex first pilots `Emotion & Voice Planner` with G20, then one narration request, preserving provider-specific field names and existing parser checks. Evaluate age 5–7 and 7–11, English and Urdu, multi-character continuity, facts, visual evidence, outputs, teaching objectives and MP4 playback. Record first-pass valid JSON, semantic rubric, actual usage, 429s, retry count, wall time and full story completion. Run one real story, then a five-story queued batch subject to measured limits. Test ten and intentional overlap only with demonstrated quota headroom and approved dispatch settings. Owner confirms the checkpoints and approves publishing in n8n. Codex can perform the rollout, verify the published version and use the backup to roll back. No new provider or billing permission is necessary for moving those two stages to G20 within the existing authorized Groq project.

Implementation progress is research complete and awaiting approval for the first phase. Static inspection, runtime historical checks, and official documentation verification are complete. Live new-model inference, account quota visibility, provider failover, projected call savings and quality comparisons are pending.


### Approved pilot · Speaker lookup savings in an inactive copy

Created `Veloura QA - Dummy Call Optimisation` (`VelouraSpeakerQA01`) from the published 105-node workflow using n8n's published export. Verified the private backup SHA-256 `5c4a7849857035e5215006b941b498dcb49ed0ddaf9fe19bf50a56652382980f`. The clone is inactive and has 107 nodes. Its original manual, production webhook and error triggers are disconnected and disabled, and its production error-workflow setting was cleared. The original published Veloura version stayed `ead502e8-8e4a-4daf-ab91-d5fef78ea8a8`. No shared custom-node files were replaced. The clone filters only the exact known no-crop request shape, forwards real requests to the existing custom operation, and restores locally generated empty answers in their original item positions. Comic composition source is identical to the published workflow. The private backup and replay evidence are under `tmp/veloura-dummy-qa-20261204-085437` in the Codex workspace.

Replayed execution 1299's five comic pages against the exact new Code nodes and original transport logic with recorded provider replies. Speaker-stage calls fell from five to zero. The saved requests had used 90 input and 10 output tokens, and replay isolated six seconds of fixed inter-item waits. This is a code-path measurement, so the wall-clock and full-story gains still need a matched fresh run. A mixed fixture preserved both real crop requests out of five, preserved positional order and errors, and rejected a count mismatch. A native n8n Code-node run on an isolated temporary database passed with `[0,1,0]` attempts across a dummy, real, dummy fixture. No provider requests were sent during these tests. Five or ten comparable stories project 25 or 50 fewer Qwen requests. Pages with actual crops still send them to the provider.

NVIDIA’s current free-hosted candidate for the next QA-only test is `nvidia/nemotron-3.5-lightning-30b-a3b`. It lists text, structured output and a hosted prototyping endpoint. Begin on `Emotion & Voice Planner` with English and Urdu fixtures, compare exact JSON and voice IDs against the saved Groq contract, then consider one narration chunk. `nvidia/nemotron-3.5-bolt-e4b` is a smaller text benchmark. `nvidia/nemotron-3.5-super-vl-120b-a12b` is an early-access vision benchmark only after text passes. NVIDIA's GPT-OSS hosted free entries are marked deprecated. The user-reported 40 RPM has not been verified against the specific account or tested. NVIDIA Developer access is for prototyping, development, testing and evaluation. This pilot has no NVIDIA credential, live model test, or provider change. Store one test account key as an n8n Header Auth credential with `Authorization` and a `Bearer` value. Keep it outside this report and exported workflow parameters. [Lightning model](https://build.nvidia.com/nvidia/nemotron-3.5-lightning-30b-a3b) · [Bolt model](https://build.nvidia.com/nvidia/nemotron-3.5-bolt-e4b) · [Vision model](https://build.nvidia.com/nvidia/nemotron-3.5-super-vl-120b-a12b) · [NVIDIA developer terms and FAQ](https://docs.api.nvidia.com/nim/docs/product)


### NVIDIA credential and bilingual QA

Verified that the owner’s `NVIDIA NIM QA` Header Auth credential is available to the same n8n project. Ran live NVIDIA inference through the inactive `Veloura QA - Dummy Call Optimisation` workflow using a separate manual fixture branch. The QA branch uses synthetic story contents only. Its checks reuse the existing voice and narration validators. The production webhook and error trigger are isolated from the QA branch. The published workflow, existing provider credentials and production routing were unchanged. The inactive copy before NVIDIA work was backed up privately under `tmp/veloura-nvidia-qa-20261204-091021` in the Codex workspace. The same folder contains the sanitized execution summaries.

`nvidia/nemotron-3.5-lightning-30b-a3b` returned HTTP 200 and structured JSON for all 12 calls in two runs. The voice-planner stage passed all six tests across English, Urdu, paper bridges and plant growth without repairs. In each fixture, all three scene IDs, four dialogue lines and two stable speaker voices were preserved. The final four-call Voice Planner batch took about 4.5 seconds including n8n overhead. No audio was synthesized during these tests.

The first Lightning narration run returned valid JSON in both languages, but only one of four individual scenes met the existing validator. The refined QA request preserved existing limits and supplied specific language and scene-timing instructions. Two of four narration fixtures then passed the automated validator in about 6.0 seconds for that batch. Manual review found that the Urdu paper example confused the flat and folded sheets and stated a later result too early. The other failed cases missed minimum narration lengths, and one Urdu output also used awkward grammar. Keep Lightning as a candidate for the voice planner and keep the existing narration route until a model passes both automatic and content checks.

The larger `nvidia/nemotron-3.5-super-vl-120b-a12b` completed four reasoning-mode requests at the HTTP level, but each used the entire 3,200-token cap for reasoning and returned no narration content. That batch took about 26.9 seconds including workflow overhead. With reasoning off, all four fixtures passed the existing narration validator in about 4.2 seconds for that batch. Two Urdu quality defects still required attention. One character name used Latin script, and a sentence put the characters on the shelf beside the plant. Added a pure Urdu-script check on spoken content, localized character name guidance, and QA checks for accidentally narrated scene directions and the specific shelf error. The QA branch now uses Lightning for voice planning and tests Super with reasoning off for narration.

The final combined run passed all four Lightning voice fixtures without repairs in 5.4 seconds for the batch. An intermediate voice run had one extra dialogue line in a silent scene, which the existing validator removed. The QA prompt now states the exact speaker sequence and empty arrays required for silent scenes. Across all voice runs, 13 of 14 passed on the first validation with no repairs. For final Super narration, three of four fixtures passed in 3.95 seconds for the batch. The paper-bridge Urdu sample passed and kept the folded-paper outcome for a later scene. The plants Urdu sample passed the script, scene-order and shelf checks, but its two scenes had 23 and 22 narrator words against the existing minimum of 25. The unused model output stays a retry result, and the minimum was preserved. Across all batches, 32 requests returned HTTP 200. These figures count both successful and rejected content responses.

These are live provider tests of two isolated workflow stages. They do not establish full-story generation time, Urdu text-to-speech or video support, the advertised 40 RPM, or an NVIDIA versus Groq speed comparison. No rate-limit headers or 429s were returned in the sampled calls. The credential value was kept inside n8n, and only credential references were saved in the QA workflow export. [Lightning model](https://build.nvidia.com/nvidia/nemotron-3.5-lightning-30b-a3b) · [Nemotron Super model](https://build.nvidia.com/nvidia/nemotron-3.5-super-vl-120b-a12b)


### 70/30 provider rollout rehearsal in inactive Veloura

Backed up `Veloura QA - Dummy Call Optimisation` before replacing its manual QA entry with the hybrid rehearsal. The copy remains inactive. Only the manual QA trigger is wired to the test branch, while the production webhook and error trigger are isolated. The published graph and renderer configuration stay untouched. Backup and sanitized results are under `tmp/veloura-split-qa-20261204-092634` in the workspace. The rehearsal uses fictional story fixtures and existing generated educational artwork. The test split counts provider requests across fixtures and is independent of the live story dispatcher.

The rehearsal ran **seven NVIDIA calls and three Groq calls** in 27.445 seconds including n8n and intentional request spacing. All ten responses returned HTTP 200. Eight met the automated checks. The two rejected cases were NVIDIA’s Urdu plants narration, with two 22-word scenes against the existing minimum of 25, and Groq Qwen’s first-image review, which missed the blue return slot. The provider buckets were assigned by stage and capability. The rehearsal did not randomly switch individual story-scene requests between models. Groq's two GPT-OSS 120B replies exposed an 8,000-token minute limit, and the second reply showed 601 tokens remaining. The tested Groq routes returned a 1,000-request daily header at the time of this rehearsal. NVIDIA's account screenshot shows up to 40 RPM. No NVIDIA 40 RPM stress test was performed.

| Stage | NVIDIA | Groq baseline or follow-up |
|---|---|---|
| Voice planning | Lightning passed English and Urdu. Measured 1,130 tokens on the English paired fixture, preserving scene order, dialogue counts, speaker IDs and stable voices. | GPT-OSS 120B passed the same English fixture, at 1,630 tokens. |
| Narration writing | Super with reasoning off passed both scenes for English paper bridges. The Urdu plants case remained below the validator's minimum. | Tested only the failed Urdu scenes through the existing Groq route after one targeted NVIDIA repair. |
| Story Planner | Super passed the real strict schema and StorySpark validator on the English paper bridge lesson, at 3,397 tokens. Its transfer answer referred to books where the setup used blocks, and one scene described the folded bridge as flat. | GPT-OSS 120B passed the same checks on the same input at 4,469 tokens. Its bridge transfer example likewise had a support-spacing inconsistency. Both outputs need the existing factual QA checks. |
| Character bible | Lightning passed the validator and preserved Riya and Ben's identities and purple/green/orange clothing. | No paired live comparison in this rehearsal. |
| Image-review input | Super processed the saved scene image and the earlier character introduction together. It matched all seven rubric values, including two children, outfit continuity, the red book outside the slot and the blue slot. | Groq Qwen matched six of seven on the same saved pair. It missed the slot’s color. This single visual pair does not establish general vision superiority. |

In the follow-up, Super wrote a 774-character prompt from the saved first scene and the earlier character reference art. It retained the locked cast IDs, clothing, red book and blue return slot. The prompt missed the preferred 650-character target but passed Veloura's existing 875-character limit. The installed image operation accepted the prompt and two JPEG reference crops in the existing 1024×1024 Cloudflare multipart contract. A local transport fixture simulated one 429 and verified the retry reused the same prompt and reference bytes. The successful stub returned the original scene image. There was no live Cloudflare generation request in this check.

The same provider follow-up produced a 29-word English narration segment for the saved library scene and preserved Ben's exact original line. A first fixture count was wrong due to an escaped regular expression. Corrected the QA code and rechecked the retained original provider reply, including its word count and scene facts.

The targeted NVIDIA Urdu retry kept the right scene order and script but returned 21 and 23 narrator words. A single bounded Groq fallback requested only `scene_1` and `scene_2`. The existing `Validation3` accepted both scenes. The fallback used 4,098 tokens and the isolated n8n test took 4.187 seconds. No earlier story, art or approved narration was regenerated by that test.

Live local media check used the accepted NVIDIA English narration, the original `Riya and Ben Return a Book` first-scene artwork, verified head hints and Ben's saved dialogue line. Piper produced 9.16 seconds of narrator audio and 1.532 seconds of dialogue. The installed renderer returned a valid 11.53-second H.264/AAC MP4 at 1920×1080 and 30 fps with one animated dialogue beat. The render endpoint took about 60.4 seconds, including encoding and the sample-frame extraction in the QA program. Frame samples showed the book and return slot, the narrator captions, and the later speaker-focused crop. The sample MP4 and frame sheet are under `output/veloura-provider-qa`. This was a real saved-scene replay, with no new generated image, media upload or full fresh five-scene workflow execution.

Recommended order is Lightning for voice planning, then Super for additional visual-review comparisons and guarded narration. Preserve the existing visual gate, factual QA and targeted Groq recovery. Keep the 70/30 ratio as a planning target for qualified text and vision stages. Count actual requests separately from output validity, and let quota, model health and failed-scene recovery change the observed split. NVIDIA's free hosted catalog is for development, prototyping and testing. This benchmark does not qualify that account for live end-user routing. [NVIDIA FAQ](https://docs.api.nvidia.com/nim/docs/product) · [Groq limits](https://console.groq.com/docs/rate-limits)

## Veloura bilingual release verification on 4 December 2026

The inactive bilingual workflow candidate and release evidence are in the n8n release-candidates folder. Sandbox execution 1380 produced reviewed scene and comic assets. The checkpoint replay verified all 23 Urdu audio clips, a 142.2-second 1080p video with corrected Urdu captions, and five validated activities. The Desktop renderer and its Urdu font were updated. Cloudflare returned HTTP 429 during fresh execution 1381. The prior Veloura publication remains active. Final fresh website generation and synchronization of the primary workflow export and GitHub remain pending. See the release status report in the candidate folder.


Regular-user execution 1382 failed after 24.3 seconds at Cloudflare character-image generation with HTTP 429. The saved English story, its activities screen, and its five-page comic download remained accessible. Automatic approval review blocked the primary workflow cutover. The Desktop release-candidates folder includes the source-only ZIP and updated QA report. GitHub was not changed.


## Cloudflare account 11 release verified

Published Veloura and the main Desktop export now use Cloudflare account 11 for all six image nodes. Sandbox 1386 rendered an Urdu story. Live site execution 1387 completed in 491.5 seconds and the regular account could access its video, activities and five-page PDF. See n8n/release-candidates/ACCOUNT11-RELEASE.md for release evidence and localization limitations.


## English-only restoration on 4 December 2026

Restored the pre-bilingual 105-node Veloura workflow and matching Desktop export. Published version `b56979b1-c086-4005-a08b-49e907302b92` uses the verified account 11 credential on all six Cloudflare image nodes. The original English frontend, dispatch and Piper route are in service. The Urdu speech route is absent. Urdu-only source files and generated QA artifacts were moved from the Desktop project into the private rollback backup. The previously generated Urdu story is excluded from the regular app and its underlying data remains recoverable.

The frontend production build and 12 frontend tests passed. All 44 backend and workflow tests passed. In the regular account, the language selector was absent, the Urdu test story was hidden, and Ira and the Wobbly Tower remained visible. Fresh English execution 1388 generated Nia and the Windy Playground in 895.9 seconds. The browser loaded its 120.7-second video without a media error, opened its activities, and downloaded its five-page comic PDF. GitHub was left unchanged.

## English visual consistency verification

Published targeted cast, prop, and illustration framing fixes in Veloura. The live test rendered a video and five comic pages, but Groq review quota forced an unchecked preview and manual inspection missed the 90% target. See docs/NIA-VISUAL-AUDIT.md for the actual frames, criteria, and remaining issues. The GitHub push was held.

