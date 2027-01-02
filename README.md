# Lernova AI

[![Cumulative CI](https://github.com/saif098-bit/FYP-Project/actions/workflows/lernova.yml/badge.svg?branch=main)](https://github.com/saif098-bit/FYP-Project/actions/workflows/lernova.yml)

**[Open Lernova](https://lernova-cloud-library.vercel.app)** · [Sign in](https://lernova-cloud-library.vercel.app/login) · [Architecture](#architecture) · [Setup](#setup) · [Test results](#test-results) · [All 22 phases](#project-history)

Lernova Ai is our Final Year Project developed collaboratively by Azam Farooq Khan and Saifullah as part of our undergraduate degree. This project represents our Joint effort to design and develop on Ai-powered learning platform for children.

Lernova turns a lesson for children aged 5–11 into a narrated video, a downloadable comic and guided activities. A parent or teacher can start with a topic, choose a suggested plot or write a brief, then revisit the lesson with up to three learners.

![Lernova home page with the Dragon L logo and illustrated sample lesson](docs/screens/Lernova-dragon.jpg)

## Inside Lernova

| Story studio | Learner progress |
| --- | --- |
| ![Story brief and topic suggestions](docs/screens/Story-studio-ready.jpg) | ![Learner charts and activity results](docs/screens/Learner-progress-dragon.jpg) |

1. **Create a brief.** Select the 5–7 or 7–11 age group, set learning objectives and add any preferences. Save a draft before leaving an unfinished form.
2. **Generate a lesson.** The dashboard reports progress as the local engine plans the story, illustrates it, creates the comic and renders the narrated video. History shows completed and failed attempts.
3. **Read, watch and discuss.** Open a story from My Stories, view the introductory picture, play the MP4 or download the comic PDF.
4. **Try the activities.** One to three learners answer together. New lessons target two comprehension questions and three everyday scenarios. The browser inserts short names into the scenarios. Hints and feedback help learners reconsider a choice. Each participant gets a progress entry. Older lessons keep their saved questions.
5. **Review progress.** Open a learner profile to see their charts and expand each story’s activity history. Prediction and recall are compared only for matching saved answers. Recent stories show when they are awaiting a learner’s first activity. Learners can revisit activities that need practice.

<details>
<summary>Administration dashboard</summary>

![Administrator overview with the light Dragon L logo](docs/screens/Admin-overview-dragon.jpg)

Administrators verify an email code after entering their password. They can review users, stories, generation attempts, storage, analytics, system health and audit history. Storage actions depend on where the API runs.

</details>

The interface previews use sample data. [Sample illustration](frontend/src/assets/garden.webp) · [Comic page](frontend/src/assets/lesson-comic.webp) · [Motion comic](frontend/src/assets/sample.webm)

## Architecture

**Phase 21 uses a hybrid deployment.** Vercel serves the website and API. Neon PostgreSQL holds the application records. Private Cloudflare R2 holds the media and two small control objects. A Docker worker on the operator’s computer runs new generation jobs.

```mermaid
flowchart TB
    UI["Learners and administrators"]
    subgraph Hosted["Vercel"]
        SPA["React · TypeScript · Vite"]
        API["FastAPI · SQLAlchemy"]
        SPA -->|/api| API
    end
    UI --> SPA
    API -->|Email and suggestions| Services["Gmail API · Groq"]
    API -->|Pooled SQL| DB[("Neon PostgreSQL")]
    API -->|Job signals| R2[("Private Cloudflare R2")]
    SPA -->|Signed media URLs| R2
    DB <-->|Direct SQL| Worker
    R2 <-->|Heartbeat and files| Worker
    subgraph Local["Local Docker"]
        Worker["Generation worker"]
        Engine["n8n · Veloura"]
        Worker <-->|Webhook and callbacks| Engine
        Engine --> Tools["Piper · FFmpeg renderer"]
    end
    Engine --> Models["Language, vision and image APIs"]
    classDef cloud fill:#e0f5ec,stroke:#28735c,color:#113e37
    classDef compute fill:#fff3d2,stroke:#ad771c,color:#402f11
    class DB,R2,API,SPA cloud
    class Worker,Engine,Tools compute
```

R2 separates control signals from media using different object prefixes. The browser receives a short-lived URL for an authorized object. Database credentials, R2 keys and n8n credentials stay on the server side.

| Capability | Docker available | Docker offline |
| --- | --- | --- |
| Website, login, administrator sign-in | Available | Available while the cloud services are healthy |
| Saved cloud lessons, progress and PDF downloads | Available | Available for assets already in R2 |
| Drafts and story suggestions | Available with the configured services | Still available with Vercel, Neon and the suggestion provider |
| New video and comic generation | Requires a healthy worker and generation services | The API declines new jobs once the heartbeat expires |
| Files stored only on the operator’s disk | Require the local serving application | Unavailable through the hosted library |

[Web routing](vercel.json) · [API entry point](api/index.py) · [Cloud worker](backend/app/cloud_worker.py) · [Worker signals](backend/app/worker_bridge.py) · [Media storage](backend/app/cloud_media.py)

### How a story reaches the library

```mermaid
sequenceDiagram
    participant UI as Browser
    participant API as Vercel API
    participant DB as Neon
    participant R as Private R2
    participant W as Docker worker
    participant N as n8n
    UI->>API: Request generation
    API->>DB: Check story owner and active job
    API->>R: Read worker heartbeat
    alt Missing or stale heartbeat
        API-->>UI: Generation offline, draft retained
    else Worker ready and limits allow
        API->>DB: Commit queued job
        API->>R: Update queue marker
        API-->>UI: Return job ID
        W->>R: Poll marker
        W->>DB: Claim queued job
        W->>N: Dispatch private webhook
        N-->>W: Report stages and send assets
        W->>DB: Save events and asset metadata
        alt Generation and upload succeed
            N-->>W: Return story content and quiz
            W->>R: Upload images, MP4 and comic PDF
            W->>R: Check size and digest metadata
            W->>DB: Commit cloud references and completion
        else Failure or cancellation detected
            W->>DB: Record failure and retry eligibility
        end
        UI->>API: Refresh job status
        API->>DB: Read current state
        API-->>UI: Show progress, lesson or failure
    end
```

- **Admission.** A repeated request for an active story returns its current job. A user can have one active story. Defaults allow ten new jobs per rolling 24 hours per user and one concurrent dispatch. [Queue policy](backend/app/generation_service.py)
- **Coordination.** The worker checks n8n health and refreshes `lernova/control/worker.json` on a roughly 12-second cycle. The API treats a heartbeat aged 75 seconds or more as stale. `queue.json` signals a change. Neon retains the job if that notification fails. The worker also checks periodically and waits while the separate local PostgreSQL database reports an active local job.
- **Generation.** The [Veloura v16.3 template](n8n/veloura-v16.3.template.json) coordinates story planning, character references, scenes, visual review, selective redraw, comic layout and quizzes. SenseNova and Groq routes support model tasks. Cloudflare Workers AI produces illustrations. [Piper](deploy/piper-service/server.py) synthesizes speech and the [renderer](video-service/) combines artwork and audio using FFmpeg. Exact provider choices depend on the workflow and credentials.
- **Recovery.** The [status router](deploy/status-router/router.py) checks failed and stopped parent executions and routes notifications to the appropriate local or cloud worker endpoint. Stale-job checks provide a further fallback. A full Docker shutdown delays notification. Provider refusals, quota limits and network failures can still interrupt a run.
- **Publication.** The worker stages files in its persistent work volume. It checks expected assets, builds the PDF from story comic pages, and compares uploaded object lengths and stored SHA-256 metadata with local values. Three unsuccessful cloud transfer attempts can leave the job failed with `cloud_upload_failed`. Preserve staged files for recovery.

### Database and media

```mermaid
erDiagram
    users ||--o{ stories : owns
    stories ||--o{ generation_jobs : tracks
    generation_jobs ||--o{ generation_job_events : records
    generation_jobs ||--o{ story_assets : produces
    stories ||--o{ activity_results : collects
    stories ||--o{ assessment_evidence : retains
```

The diagram shows the main learning relationships. The following tables also cover authentication and administration.


| Table | Stored data |
|---|---|
| `users` | Account, password hash, verification, role, activation, session version, and login metadata |
| `otp_codes` | Purpose-bound, expiring email codes stored as HMAC hashes |
| `stories` | User-owned story input, objectives, language, and lifecycle status |
| `generation_jobs` | Job state, attempt, input snapshot, result content, reported stage, and failure summary |
| `generation_job_events` | Append-only n8n progress events |
| `story_assets` | Asset owner, kind/index, content type, size, and local or R2 reference |
| `activity_results` | Learner activity outcomes |
| `assessment_evidence` | Versioned pre/post/delayed assessment response evidence |
| `admin_audit` | Administrator account/status actions |
| `admin_account_notifications` | Account-change email notification delivery/outbox state |

[Accounts and lessons](backend/app/models.py) · [Jobs and assets](backend/app/generation_models.py) · [Administration](backend/app/admin_models.py)

Neon stores structured records, including the saved quiz in the job result. R2 stores file bytes under `lernova/v1/`. A cloud asset has an `r2/` reference in `story_assets.rel_path`. An unprefixed path resolves against the serving application’s local media root. The worker also uploads a separate `comic.pdf` for each published cloud job.

### Phase 21 cover loading

The [story list](backend/app/routers/stories.py) fetches stories, the result count and owner-scoped artwork in one query. The dashboard displays the cards while History loads separately. My Stories selects the latest completed job’s cover or first scene. Missing artwork on that job never causes the list to reuse a previous attempt’s illustration.

The API returns a signed preview valid for up to ten minutes. It can reuse a signature within a five-minute window. Dashboard, My Stories, History, the lesson introduction and the video poster can use that preview. If signing fails or a URL expires, the browser can retry through the [authenticated media endpoint](backend/app/routers/library.py). Treat signed URLs as temporary access credentials. Full-size artwork and network latency still affect loading time.

## Accounts and access

Registration, email verification and password recovery use purpose-specific email codes. The hosted service uses the Gmail API. Local development can use SMTP. Passwords use bcrypt. The API checks signed sessions in HTTP-only cookies and requires `X-Requested-With: StorySpark` for browser writes. Story ownership and administrator privileges are checked on the server. StorySpark and Veloura remain in service names and integration identifiers.

**Returning to a lesson.** Learners can select **Keep me signed in for 30 days**. The same browser profile can restore the last supported page and lesson step after server validation. It does not restore unsaved text or the exact video timestamp. Sign-out clears the saved destination. Expiry, revocation and cleared cookies can require a new login. On shared devices, clear the checkbox and sign out after use.

Administrator sessions require separate email verification. There is no default administrator. Use the [administrator tool](backend/app/tools_admin.py) only with the intended database and an authorized account.

## API reference

These routes use the Vercel origin. See the [router registration](backend/app/main.py) and [route implementations](backend/app/routers/) for payloads and permissions.


| Area | Routes |
|---|---|
| Health | `GET /api/health` |
| Authentication | `/api/auth/register`, `/api/auth/verify-email`, `/api/auth/resend-verification`, `/api/auth/login`, `/api/auth/me`, `/api/auth/logout`, `/api/auth/forgot-password`, `/api/auth/verify-reset-code`, `/api/auth/reset-password`, `/api/auth/admin/resend`, `/api/auth/admin/verify`, `/api/auth/admin/password` |
| Stories | `GET/POST /api/stories`, `GET/PUT/DELETE /api/stories/{story_id}` |
| Suggestions | `POST /api/story-ideas`, `POST /api/story-directions` |
| Generation | `GET /api/stories/{story_id}/generation`, `POST /api/stories/{story_id}/generate` |
| History and experience | `GET /api/history`, `GET /api/stories/{story_id}/experience`, `GET /api/stories/{story_id}/media/{kind}`, `GET /api/stories/{story_id}/comic.pdf` |
| Learning records | `POST /api/stories/{story_id}/activity-results`, `POST /api/stories/{story_id}/assessment-checkpoints`, `GET /api/learner-progress`, `GET /api/learner-progress/details` |
| Admin portal | `/api/admin/overview`, `/api/admin/notifications`, `/api/admin/users`, `/api/admin/users/{user_id}`, `/api/admin/users/{user_id}/password`, `/api/admin/users/{user_id}/status`, `/api/admin/stories`, `/api/admin/stories/{story_id}`, `/api/admin/stories/{story_id}/media/{kind}`, `/api/admin/generations`, `/api/admin/generations/{job_id}`, `/api/admin/analytics`, `/api/admin/system`, and `/api/admin/logs` |
| Admin storage | `GET /api/admin/storage`, `GET /api/admin/storage/usage`, `POST /api/admin/storage/{sid}/archive` (local mode only), `DELETE /api/admin/storage/{sid}` |

**Worker-only callbacks.** The hosted API excludes the n8n router. Under `/api/internal/n8n`, the worker accepts `POST /jobs/{job_id}/progress`, `PUT /jobs/{job_id}/assets/{kind}`, `POST /jobs/{job_id}/complete`, `POST /jobs/{job_id}/fail` and `POST /executions/fail`. Job callbacks use an attempt-specific token. Keep this listener private.

## Setup

### Hosted library and local worker

Use the [hybrid deployment guide](HYBRID-DEPLOYMENT.md) for environment variables, build commands and the status router. Use separate projects and credentials for a test installation.

1. **Prepare Neon.** Restore a compatible, authorized PostgreSQL snapshot into an isolated database. Check tables, ownership and job references. In cloud mode FastAPI skips the local startup schema routine. A Vercel release does not migrate the database.
2. **Prepare private R2 storage.** Copy and verify authorized media and PDFs before changing references in the copied database. Keep originals until a separate restore test passes. Grant the application access to the intended bucket only.
3. **Configure Vercel.** Deploy from the repository root with `CLOUD_LIBRARY=true`, `COOKIE_SECURE=true`, the HTTPS frontend origin, a private signing secret and the pooled Neon URL. Configure R2, Gmail OAuth and server-side `GROQ_API_KEY` for suggestions. Never expose these values through `VITE_*`.
4. **Configure the worker.** Use `CLOUD_WORKER=true`, a direct Neon URL, the separate `LOCAL_DATABASE_URL` for the busy check, the same private bucket and the worker’s webhook and callback credentials. Keep the staging volume. Start the local engine, worker and status router as documented in the guide.
5. **Check boundaries.** Verify login and an existing cloud video and PDF before starting a new job. Check engine availability in the admin portal. Use an authorized test account for live generation because provider calls consume quota.

### Local development

Use a disposable PostgreSQL database and private test settings. The browser development server proxies `/api` to FastAPI on port 8000. The following PowerShell commands start the web components only.

```powershell
# Start at the repository root. Use a separate checkout for testing.
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
if (-not (Test-Path frontend\.env)) { Copy-Item frontend\.env.example frontend\.env }
```

Set `DATABASE_URL`, `SECRET_KEY` and `FRONTEND_ORIGIN=http://localhost:5173` in `backend/.env`. Leave cloud mode off. Use `VITE_API_BASE_URL=/api` in `frontend/.env`. Configure test email delivery for verification flows.

```powershell
# Terminal 1, from the root
Set-Location backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

```powershell
# Terminal 2, from the root
Set-Location frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. The local API documentation is at `http://127.0.0.1:8000/docs`. This loopback configuration is for web development. Docker callbacks require the separate worker setup.

<details>
<summary>Legacy Compose recovery stack</summary>

The [Compose configuration](docker-compose.yml) describes a separate installation. It includes PostgreSQL on host port 5433, the web service on 8000, n8n on 5678, the task runner, Piper, voices and the renderer. Its initializer imports the legacy workflow. It does not install the current hybrid worker or publish the v16.3 template. Avoid starting this stack alongside existing services on the same ports.

Check configuration without launching containers using `docker compose --env-file .env.example config --quiet`. Preserve the database, media, n8n and voice volumes and the original n8n encryption key. Never remove volumes as a troubleshooting shortcut.

</details>

## Releases

```mermaid
flowchart TD
    Push["Phase push, main push, pull request to main or manual run"] --> CI["Run 21 cumulative checks"]
    CI -->|Failure| Stop["Stop before deployment"]
    CI -->|Success| Gate{"Push to main?"}
    Gate -->|No| Report["Report checks only"]
    Gate -->|Yes| Build["Stage tested commit on Vercel"]
    Build --> Verify["Check revision and production target"]
    Verify -->|Eligible| Promote["Promote and verify alias, API and website"]
    Promote -->|Healthy| Live["Release verified"]
    Promote -->|New deployment active but unhealthy| Back["Attempt to restore previous deployment"]
```

[GitHub Actions](.github/workflows/lernova.yml) serializes production releases. The [release script](deploy/release.mjs) checks the production alias, `/api/health` and `/stories/new`. If promotion or recovery is uncertain, inspect the Actions log and active Vercel deployment before retrying.

Keep the independent Vercel Git integration disconnected to avoid a second deployment path. The deploy job uses `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` from GitHub secrets. It deploys the web application. Worker images, workflow publication, database changes and media migration require separate operator steps.

## Test results

| Evidence | What it establishes |
| --- | --- |
| [Phase 21 branch](https://github.com/saif098-bit/FYP-Project/actions/runs/52496497022) | All 21 checks passed for the cover implementation. |
| [Main and Vercel](https://github.com/saif098-bit/FYP-Project/actions/runs/52571368216) | All 21 checks passed again. The production alias served [b9543df](https://github.com/saif098-bit/FYP-Project/commit/b9543dfdb9c6aa81e01d1ef589932bfd108d75a4). |
| [Screenshot correction](https://github.com/saif098-bit/FYP-Project/actions/runs/52573287041) | Branch checks passed for the fully visible Story Studio capture. |
| [Session and canvas tests](https://github.com/saif098-bit/FYP-Project/actions/runs/52491376868) | Phase 20 covered session recovery, switching accounts, logout and workflow layout. |
| Live browser check on Phase 21 | Login succeeded, both dashboard and My Stories covers loaded, the lesson image displayed, the video poster decoded and logout succeeded. No page errors were recorded. |

In one before-and-after Chrome check with the same QA account, the first dashboard cover appeared in **2.35 seconds**, down from **8.27 seconds** after dashboard navigation. Both My Stories images loaded in **5.46 seconds** after the change. These are observations from one account and network. The test checked existing assets without generating a new story or timing full video playback.

### Reproduce the checks

The [workflow file](.github/workflows/lernova.yml) defines the complete environment. Verification uses disposable PostgreSQL 16, FastAPI, Chrome and FFmpeg. Browser fixtures and simulated callbacks exercise failure cases without paid generation. Live provider availability, email delivery and physical phone behavior require separate checks.

```powershell
# Frontend, from the repository root
Push-Location frontend
npm ci
npm test
npm run build
Pop-Location

# Cover tests, with the Python environment above and isolated settings
Push-Location backend
..\.venv\Scripts\python.exe -m unittest discover -s tests -p test_cover_previews.py -v
Pop-Location
```

[Backend cover tests](backend/tests/test_cover_previews.py) exercise owner isolation, latest-job selection and signing fallback. [Chrome checks](checks/phase21_browser.cjs) cover delayed History, expired URLs and the video poster at 390 and 1440 pixels. Follow the Phase 21 Actions step to serve the built frontend on port 4197 with Chrome and `playwright-core`.

## Project history

The 22 branches are cumulative verification milestones. [Detailed test scope](MILESTONES.md) · [Latest main runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Amain)


| Branch | Added coverage | GitHub Actions |
| --- | --- | --- |
| [phase-01-foundation](https://github.com/saif098-bit/FYP-Project/tree/phase-01-foundation) | Source and configuration hygiene | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-01-foundation) |
| [phase-02-database](https://github.com/saif098-bit/FYP-Project/tree/phase-02-database) | PostgreSQL schema and foreign keys | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-02-database) |
| [phase-03-authentication](https://github.com/saif098-bit/FYP-Project/tree/phase-03-authentication) | Session tokens, passwords and branded email | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-03-authentication) |
| [phase-04-backend-api](https://github.com/saif098-bit/FYP-Project/tree/phase-04-backend-api) | FastAPI, validation, dispatch and quizzes | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-04-backend-api) |
| [phase-05-frontend](https://github.com/saif098-bit/FYP-Project/tree/phase-05-frontend) | Learner UI, TypeScript and production build | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-05-frontend) |
| [phase-06-ai-workflow](https://github.com/saif098-bit/FYP-Project/tree/phase-06-ai-workflow) | Veloura v16.3 and comic layout | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-06-ai-workflow) |
| [phase-07-media-engine](https://github.com/saif098-bit/FYP-Project/tree/phase-07-media-engine) | Motion tests and a real FFmpeg render | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-07-media-engine) |
| [phase-08-admin-portal](https://github.com/saif098-bit/FYP-Project/tree/phase-08-admin-portal) | Administrator HTTP flows and permissions | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-08-admin-portal) |
| [phase-09-integration](https://github.com/saif098-bit/FYP-Project/tree/phase-09-integration) | Private drafts across sessions and simulated callbacks | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-09-integration) |
| [phase-10-testing](https://github.com/saif098-bit/FYP-Project/tree/phase-10-testing) | Mobile Chrome story editor and Compose configuration | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-10-testing) |
| [phase-11-hybrid-cloud](https://github.com/saif098-bit/FYP-Project/tree/phase-11-hybrid-cloud) | Vercel, Neon, private R2, Gmail API and the local generation worker | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-11-hybrid-cloud) |
| [phase-12-learner-activities](https://github.com/saif098-bit/FYP-Project/tree/phase-12-learner-activities) | Responsive landing refinements, group activities and Veloura quiz validation | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-12-learner-activities) |
| [phase-13-logo-refresh](https://github.com/saif098-bit/FYP-Project/tree/phase-13-logo-refresh) | Supplied logo kit, email branding and responsive logo placement | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-13-logo-refresh) |
| [phase-14-visual-redraw](https://github.com/saif098-bit/FYP-Project/tree/phase-14-visual-redraw) | Evidence-based review and selective scene redraw | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-14-visual-redraw) |
| [phase-15-story-continuity](https://github.com/saif098-bit/FYP-Project/tree/phase-15-story-continuity) | Character references across redraws and verified cloud delivery | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-15-story-continuity) |
| [phase-16-dragon-progress](https://github.com/saif098-bit/FYP-Project/tree/phase-16-dragon-progress) | Dragon L, solo scenarios and progress charts | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-16-dragon-progress) |
| [phase-17-automatic-deploy](https://github.com/saif098-bit/FYP-Project/tree/phase-17-automatic-deploy) | Tested main releases to Vercel | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-17-automatic-deploy) |
| [phase-18-planner-recovery](https://github.com/saif098-bit/FYP-Project/tree/phase-18-planner-recovery) | Story planner JSON recovery | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-18-planner-recovery) |
| [phase-19-story-reliability](https://github.com/saif098-bit/FYP-Project/tree/phase-19-story-reliability) | Visual continuity, image recovery and quiz quality | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-19-story-reliability) |
| [phase-20-session-and-canvas](https://github.com/saif098-bit/FYP-Project/tree/phase-20-session-and-canvas) | Learner session recovery, last page and canvas layout | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-20-session-and-canvas) |
| [phase-21-cover-performance](https://github.com/saif098-bit/FYP-Project/tree/phase-21-cover-performance) | Private story previews, faster dashboard and cover fallback | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-21-cover-performance) |
| [phase-22-learner-progress](https://github.com/saif098-bit/FYP-Project/tree/phase-22-learner-progress) | Learner profiles, story history and paired prediction and recall checks | [Runs](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Aphase-22-learner-progress) |

## Storage and recovery

- **Back up both layers.** Keep a Neon database snapshot and a matching inventory and backup of R2 objects, including comic PDFs. A database dump alone cannot restore the files. Keep separate backups for local PostgreSQL, local media, work volumes and encrypted workflow credentials.
- **Check capacity before generation.** The [upload code](backend/app/cloud_media.py) checks a 9,000,000,000-byte application threshold before transferring assets. Monitor actual bucket usage separately. This threshold does not define the provider’s billing allowance.
- **Archive from the correct installation.** The hosted API rejects local archive requests. A local archive verifies downloaded files before switching references. Only the application that can reach those files can serve them. Keep cloud copies for lessons that must remain accessible while Docker is off.
- **Distinguish removal from archiving.** Learners cannot delete stories with stored assets. The [administrator storage routes](backend/app/routers/admin.py) require confirmation for permanent deletion and operate on storage reachable by that installation. Independent backups and separate installations need their own retention policy.
- **Test recovery in isolation.** Restore a copy of the database and the corresponding objects. Verify owner access, cross-account denial, video playback, a PDF download and progress records before directing users to the restored environment. Keep secrets, signed URLs and real learner records out of Git and screenshots.
