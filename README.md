# Lernova AI

Lernova AI is a web application for creating illustrated, narrated learning stories for children. A learner or parent can set a topic, age group, learning objectives, and optional preferences; the application saves the story request, runs a generation workflow, and presents completed story materials in a guided learning experience.

The user-facing brand is **Lernova AI**. Existing service, workflow, and directory names still include **StorySpark** and **Veloura**.

> Story generation depends on configured n8n credentials and external AI providers. The source includes the workflow and local media services, but those third-party calls are not a self-contained offline feature.

## Phase 21 · Faster story covers

[Open Lernova](https://lernova-cloud-library.vercel.app) · [Sign in](https://lernova-cloud-library.vercel.app/login) · [Hybrid setup](HYBRID-DEPLOYMENT.md) · [Test history](MILESTONES.md)

![Lernova AI home page with the Dragon L logo](docs/screens/Lernova-dragon.jpg)

The dashboard now displays covers as soon as the story list arrives. History loads separately. **My Stories** shows artwork for completed stories, using the first scene when there is no dedicated cover. The lesson and video player reuse the same private preview when available.

The server checks ownership before signing a short-lived R2 link. A local file or expired preview uses the authenticated media route. The original illustrations stay intact. First loads still depend on image size and connection speed.

### Inside Lernova

These screenshots show the current interface with sample data.

| Story studio | Learner progress |
| --- | --- |
| ![Story brief and topic suggestions](docs/screens/Story-studio-dragon.jpg) | ![Learner charts and activity results](docs/screens/Learner-progress-dragon.jpg) |

<details>
<summary>View the administration dashboard</summary>

![Administration overview with the light Dragon L mark](docs/screens/Admin-overview-dragon.jpg)

</details>

## Phase 20 · Session recovery and workflow layout

### Returning to a lesson

1. Sign in as a learner. **Keep me signed in for 30 days** is selected by default. Clear it on a shared device and sign out when finished.
2. Open a completed story, continue to the video and choose **Try the activities**.
3. Close the browser, then reopen the [Lernova home page](https://lernova-cloud-library.vercel.app/) in the same browser profile. With a valid session, the site returns to the last supported page and story step.

The browser saves a page address for each learner. The server checks the secure, HTTP-only session cookie before the app opens a private page. A short connection failure triggers retries. If the initial check still cannot finish, **Try again** repeats the session check. Signing out clears the saved page. A session can expire or be revoked before 30 days. Private browsing, cleared cookies and a different device can also require a new sign-in.

Switching tabs keeps the open form in memory. Save a draft before closing the browser to keep unfinished text. The resume feature tracks the lesson step, not the exact video timestamp. Administrators still verify their email code and use a separate session policy.

### What was verified

| Check | Phase 20 result |
| --- | --- |
| [Branch checks](https://github.com/saif098-bit/FYP-Project/actions/runs/52490915682) | All 20 phases passed, including simulated session failures, account isolation, sign-out and canvas spacing. |
| [Main checks and automatic deployment](https://github.com/saif098-bit/FYP-Project/actions/runs/52491376868) | All 20 phases passed again. Vercel served [commit `c7ca242`](https://github.com/saif098-bit/FYP-Project/commit/c7ca2426733a14f7695a8d37d344843d4e4da7a7) on the production URL. |
| Live learner sign-in | A QA account reopened Progress in a second tab, recovered from a brief connection loss and resumed the same story quiz after a full Chrome restart. |
| Mobile-width checks | At 390 px, reload and the sign-in link returned to the quiz. After sign-out, a protected page required login again. |
| Workflow editor | The published canvas reopened with 98 processing nodes, five section panels and 111 connections. Only positions changed. The layout check preserved branch order. |

The live test used desktop Chrome at 1440 px and 390 px. It verified the cookie expiry setting, not 30 days of elapsed use. It used an existing story without starting generation or submitting answers.

### Deployment and availability

| Service | Responsibility |
| --- | --- |
| Vercel | Serves React and FastAPI on one HTTPS origin. |
| Neon PostgreSQL | Stores accounts, stories, progress and generation jobs. |
| Private Cloudflare R2 | Stores cloud media, including videos and comic PDFs. |
| Gmail API | Delivers verification, password reset and administrator codes for the cloud site. |
| Local Docker worker | Runs story generation through n8n, Piper and the renderer. |

With the worker offline, users can still sign in, open cloud-backed stories and access the admin portal. New generation needs the worker and its media services. Files available only on a local disk must be copied to cloud storage before they can be served independently.

GitHub Actions tests phase branches and pull requests. A push to `main` runs the full suite before staging a Vercel build. The [release script](deploy/release.mjs) checks the commit and production alias, promotes the build and checks site health. It attempts to restore the previous deployment if those checks fail. The web release leaves Docker, the published workflow and database migrations under separate control.

## Review the project

**[View phases 01–21 in order](#phases-0121)** · [Latest cumulative checks](https://github.com/saif098-bit/FYP-Project/actions?query=branch%3Amain)

[![Cumulative CI](https://github.com/saif098-bit/FYP-Project/actions/workflows/lernova.yml/badge.svg?branch=main)](https://github.com/saif098-bit/FYP-Project/actions/workflows/lernova.yml)

The 21 branches below track cumulative verification milestones for the application. Open a branch to inspect its code or select **Runs** to check the latest result for its commit. [Detailed test scope](MILESTONES.md)

The scenario readability follow-up uses short, distinct learner names and one connected paragraph for each everyday situation. Full entered names remain attached to activity results. The authoring template also asks for relevant details and clear pronoun references. [Implementation and test scope](MILESTONES.md#scenario-readability-follow-up)

### Phases 01–21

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

### What the checks demonstrate

- Real services in CI include a disposable PostgreSQL 16 database, FastAPI, a local admin HTTP server, Chromium-based Chrome and FFmpeg. The media fixture uses a synthetic image and tone.
- Email delivery, AI suggestions and n8n callbacks use test doubles. CI does not run external AI providers, live Piper voices, or a production n8n instance. No production data or deployment credentials are needed.
- The **v16.3** review template is [here](n8n/veloura-v16.3.template.json). It contains embedded SenseNova and Groq gateways. Rebind the credentials and replace the Cloudflare account placeholders in an isolated instance before use. The template validates the local callback host. Review that restriction before moving the web service.
- The original Compose recovery configuration and the legacy workflow harness below still refer to `veloura.storyspark.json`. They do not install v16.3. CI validates Compose syntax only. It never starts that stack or publishes workflows.

## Learner activities

After watching, one to three learners can enter distinct names or nicknames and answer together. The session presents up to two story questions followed by up to three everyday scenarios from the saved quiz. The updated Veloura template authors three longer scenarios around the story lesson and includes clues and choice-specific feedback. Names are inserted in the browser. The group shares one set of answers, and each named learner gets a progress entry through the existing activity endpoint. Older stories use the activities already saved with them.

See [the hybrid deployment guide](HYBRID-DEPLOYMENT.md) for the cloud library and local worker setup.

## Features

- Email-verified learner accounts, sign-in, password reset, and private story ownership.
- Story drafts with topic, age group (`5-7` or `7-11`), learning objectives, and optional notes.
- AI-assisted story idea and story-direction suggestions.
- Asynchronous story generation with reported stages, retryable failures, and a per-user daily limit.
- Generated character and scene illustrations, comic pages, narration, a motion-comic MP4, and story quiz activities.
- A guided experience with curiosity, story, and review activities; learner responses and assessment evidence are saved.
- History, learner progress, authenticated media streaming, and a PDF of story pages.
- Administrator sign-in with an additional email code, account/story/generation management, analytics, system status, and audit history.

## Technology

| Area | Technologies |
|---|---|
| Web client | React 18, TypeScript, Vite, React Router, Framer Motion |
| API | Python 3.13, FastAPI, Pydantic, SQLAlchemy |
| Database | PostgreSQL 16, psycopg2 |
| Authentication | bcrypt password hashes, PyJWT signed sessions, email OTP, HTTP-only cookies |
| Workflow orchestration | n8n 2.27.5, custom n8n nodes and operations, external task runner |
| Image generation | Cloudflare Workers AI image endpoints using Black Forest Labs FLUX models |
| Language and vision models | Groq Chat Completions and NVIDIA NIM endpoints, selected by workflow branches |
| Narration | Local Piper TTS service and ONNX voice files |
| Video assembly | Python, Pillow, NumPy, FFmpeg; optional Rhubarb lip-sync and local shot-selection model |
| Runtime | Docker Compose; Vite development server for frontend development |

## Architecture

The diagram below describes the local Docker stack. See [deployment and availability](#deployment-and-availability) for the hosted library.

```mermaid
flowchart LR
    Browser[Browser]
    SPA[React application]
    API[FastAPI]
    DB[(PostgreSQL)]
    N8N[n8n workflow]
    Groq[Groq API]
    NVIDIA[NVIDIA NIM]
    CF[Cloudflare image API]
    Piper[Piper narration service]
    Renderer[Motion-comic renderer]
    Media[(Media storage)]

    Browser --> SPA
    SPA -->|same-origin API; session cookie and CSRF header| API
    API --> DB
    API -->|enqueue generation| N8N
    N8N --> Groq
    N8N --> NVIDIA
    N8N --> CF
    N8N --> Piper
    N8N --> Renderer
    N8N -->|signed progress, asset, completion callbacks| API
    API --> DB
    API --> Media
    SPA -->|authenticated media and PDF requests| API
```

In the full Docker deployment, the `web` container serves the Vite build and FastAPI on port `8000`. The browser never calls n8n directly. FastAPI owns user authentication, story records, generation-job state, callback validation, media access control, and persistence.

The primary services in `docker-compose.yml` are:

| Compose service | Responsibility |
|---|---|
| `db` | PostgreSQL; host port `5433`, container port `5432` |
| `init` | Imports the workflow and encrypted n8n credentials on first initialization |
| `n8n` | Executes `n8n/veloura.storyspark.json`; host port `5678` |
| `runner` | External n8n task runner with the custom `sharp` image tooling |
| `voices` / `piper` | Downloads voice files into a named volume and synthesizes narration |
| `veloura-renderer-main` | Renders motion-comic MP4 files |
| `web` | Serves the built frontend and FastAPI; host port `8000` |

Docker Compose persists database, media, n8n, renderer, and voice data in named volumes. The database volume is named `storyspark-recovery_database`; the app's media volume is separate. `docker compose down` preserves named volumes. **Do not use `docker compose down -v` if you need to keep data.**

## Generation workflow and AI engines

The n8n workflow is the generation orchestrator. FastAPI creates a job and calls the active production webhook. n8n reports stage progress and uploads media back to authenticated FastAPI callback endpoints. The job state and story content are stored in PostgreSQL; media bytes are stored under the configured media root.

```mermaid
sequenceDiagram
    participant UI as React client
    participant API as FastAPI
    participant DB as PostgreSQL
    participant WF as n8n workflow
    participant Providers as AI/TTS providers
    participant Render as Video renderer

    UI->>API: POST /api/stories/{id}/generate
    API->>DB: Save queued generation job
    API->>WF: POST production webhook
    WF->>API: Progress callbacks
    WF->>Providers: Story, character, image, and review requests
    WF->>Providers: Piper scene narration requests
    WF->>Render: Render supplied artwork and audio
    WF->>API: Upload scene/comic images and MP4
    WF->>API: Complete job with story content and quiz
    API->>DB: Persist job, events, and asset metadata
    UI->>API: Read status, experience, and protected media
```

The workflow reports `planning`, `script`, `characters`, `images`, `narration`, `comic`, and `video` stages. It includes story planning, character references, scene planning and illustration, visual checks/recovery, comic layout, quiz assembly/validation, Piper audio, opening pages, and video assembly. Exact branch order and model selection are encoded in the workflow export.

| Engine/model | Implemented responsibility |
|---|---|
| Groq Chat Completions (`https://api.groq.com/openai/v1/chat/completions`) | Story planning and structured language tasks in n8n; the backend also uses Groq for story ideas and directions. The configured backend default is `openai/gpt-oss-20b`; the workflow's default chat-model expression uses `openai/gpt-oss-120b`. |
| Groq workflow model routes | Workflow recovery/selection code includes `openai/gpt-oss-20b`, `meta-llama/llama-4-scout-17b-16e-instruct`, `llama-3.3-70b-versatile`, and `qwen/qwen3.8-27b`. These are branch-dependent choices, not a claim that every generation calls every model. |
| NVIDIA NIM (`https://integrate.api.nvidia.com`) / GLM | The workflow contains a GLM planning route (`glm-5.3-flash`) and a vision-audit route. Vision-audit code includes candidate IDs from NVIDIA, Meta, and Google; model selection is workflow-controlled. |
| Cloudflare Workers AI (`https://api.cloudflare.com`): `black-forest-labs/flux-1-schnell` | Character-reference image generation. |
| Cloudflare Workers AI: `black-forest-labs/flux-2-klein-4b` | Adventure, scene, and final-scene image generation/recovery. |
| Piper (`piper` service; `/synthesize`, `/synthesize_scene`) | Local text-to-speech. The default voice is `en_US-lessac-medium`; the voice manifest also includes `en_GB-alan-medium`, `en_US-amy-medium`, `en_US-hfc_female-medium`, `en_US-lessac-high`, `en_US-ryan-high`, and `en_US-ryan-medium`. |
| FFmpeg, Pillow, NumPy | Compose supplied illustrations and Piper narration into H.264/AAC motion-comic MP4 output. This renderer is not a generative video model. |
| Renderer (`veloura-renderer-main`, `/render`) | Builds an MP4 from the generated panels, narration, captions, and transitions. `GET /health` reports renderer availability. |
| Rhubarb and local shot model | Optional facial animation for eligible illustrated faces and optional local shot direction. The renderer's default shot-direction mode is `legacy`; the local selector reads `video-service/shot-model.json`. |

The workflow's visual-audit code contains additional NVIDIA/Meta/Google candidate model IDs. They are selected by workflow logic and are not all guaranteed to be invoked on a given run. Provider credentials are configured in n8n; the backend's `GROQ_API_KEY` is used for the separate story-idea/direction endpoints.

The candidate identifiers present in the workflow's visual-audit request code are `nvidia/llama-3.1-nemotron-nano-vl-8b-v1`, `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning`, `nvidia/nemotron-3.5-super-vl-120b-a12b`, `meta/llama-3.2-11b-vision-instruct`, `meta/llama-3.2-90b-vision-instruct`, `meta/llama-4-maverick-17b-128e-instruct`, `meta/llama-4-scout-17b-16e-instruct`, `google/gemma-4-31b-it`, `google/diffusiongemma-26b-a4b-it`, and `meta/muse-glimmer-30b`. These are candidate IDs in the visual-audit code, not a promise that every model is enabled or called for every story.

## User experience and data flow

1. A signed-in user creates or edits a story draft.
2. FastAPI validates ownership and input, creates a generation job, and dispatches it to n8n. The default queue concurrency is one job; the default limit is ten new jobs per user per rolling 24-hour period.
3. n8n sends signed progress callbacks, uploads typed media, then completes or fails the job.
4. FastAPI stores story text, objectives, characters, scenes, quiz data, job events, and asset metadata in PostgreSQL. Uploaded media files are stored under `MEDIA_DIR`.
5. The learner opens the guided story experience, views authenticated media, and can record quiz/activity responses and assessment checkpoints.

Media paths are never provided by the browser. The API checks the signed-in user's ownership before serving the latest completed job's images, video, or PDF. The PDF contains story comic pages. Deleting a story removes its database records; the current implementation does not automatically remove orphaned media files.

### Database entities

| Table | Stored data |
|---|---|
| `users` | Account, password hash, verification, role, activation, session version, and login metadata |
| `otp_codes` | Purpose-bound, expiring email codes stored as HMAC hashes |
| `stories` | User-owned story input, objectives, language, and lifecycle status |
| `generation_jobs` | Job state, attempt, input snapshot, result content, reported stage, and failure summary |
| `generation_job_events` | Append-only n8n progress events |
| `story_assets` | Asset owner, kind/index, content type, size, and relative file path |
| `activity_results` | Learner activity outcomes |
| `assessment_evidence` | Versioned pre/post/delayed assessment response evidence |
| `admin_audit` | Administrator account/status actions |
| `admin_account_notifications` | Account-change email notification delivery/outbox state |

Relationships: a user owns stories and generation jobs; a story has generation jobs, activity results, and assessment evidence; each generation job has progress events and media assets. Admin audit rows may refer to actor and target users. The JSON result field stores the validated generated story content alongside job metadata.

The application creates SQLAlchemy metadata at startup and applies additive compatibility updates for the story language and administrator columns/constraints. No Alembic migration workflow is present.

## Authentication and administration

- Registration, email verification, and password reset use purpose-specific email codes. Regular learner sign-in uses email and password; administrator sign-in adds a separate email code.
- Passwords use bcrypt hashes; the browser session is a signed JWT in an HTTP-only cookie. Browser-originated non-GET API requests require the `X-Requested-With: StorySpark` CSRF header; n8n callbacks use server-to-server secrets instead.
- Admin sign-in requires the account password and an additional email code. Admin routes recheck the current role and session verification.
- There is no default administrator. A server operator can authorize a verified account or create/invite an admin with `backend/app/tools_admin.py`. Configure the email provider for your deployment before sending invitations or sign-in codes.

From `backend/` with its environment configured and the database reachable, `..\.venv\Scripts\python.exe -m app.tools_admin admin@example.com` promotes an existing verified account. Add `--invite` to create an administrator account whose owner sets a password through the reset flow.

## API structure

All browser/API paths use the `/api` prefix. Story and media reads are authenticated and owner-scoped.

| Area | Routes |
|---|---|
| Health | `GET /api/health` |
| Authentication | `/api/auth/register`, `/api/auth/verify-email`, `/api/auth/resend-verification`, `/api/auth/login`, `/api/auth/me`, `/api/auth/logout`, `/api/auth/forgot-password`, `/api/auth/verify-reset-code`, `/api/auth/reset-password`, `/api/auth/admin/resend`, `/api/auth/admin/verify`, `/api/auth/admin/password` |
| Stories | `GET/POST /api/stories`; `GET/PUT/DELETE /api/stories/{story_id}` |
| Suggestions | `POST /api/story-ideas`; `POST /api/story-directions` |
| Generation | `GET /api/stories/{story_id}/generation`; `POST /api/stories/{story_id}/generate` |
| History and experience | `GET /api/history`; `GET /api/stories/{story_id}/experience`; `GET /api/stories/{story_id}/media/{kind}`; `GET /api/stories/{story_id}/comic.pdf` |
| Learning records | `POST /api/stories/{story_id}/activity-results`; `POST /api/stories/{story_id}/assessment-checkpoints`; `GET /api/learner-progress` |
| n8n callbacks | `POST /api/internal/n8n/jobs/{job_id}/progress`; `PUT /api/internal/n8n/jobs/{job_id}/assets/{kind}`; `POST /api/internal/n8n/jobs/{job_id}/complete`; `POST /api/internal/n8n/jobs/{job_id}/fail`; `POST /api/internal/n8n/executions/fail` |
| Admin portal | `/api/admin/overview`, `/api/admin/notifications`, `/api/admin/users`, `/api/admin/users/{user_id}`, `/api/admin/users/{user_id}/password`, `/api/admin/users/{user_id}/status`, `/api/admin/stories`, `/api/admin/stories/{story_id}`, `/api/admin/stories/{story_id}/media/{kind}`, `/api/admin/generations`, `/api/admin/generations/{job_id}`, `/api/admin/analytics`, `/api/admin/system`, and `/api/admin/logs` |

Interactive API documentation is available at `/docs` when the FastAPI application is running.

## Configuration

Copy the templates, then replace placeholders with your own values. Do not commit `.env` files or credential values.

| File | Purpose and important variables |
|---|---|
| Root `.env` | Docker Compose: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `SECRET_KEY`, `N8N_ENCRYPTION_KEY`, `VELOURA_ENCRYPTED_CREDENTIALS`, `RUNNER_TOKEN`, `N8N_CALLBACK_SECRET`, `N8N_WEBHOOK_SECRET`, `CF_ACCOUNT_*`, SMTP settings, `GROQ_API_KEY`, and `STORY_IDEAS_MODEL`. |
| `backend/.env` | Local FastAPI run: `DATABASE_URL`, `SECRET_KEY`, `FRONTEND_ORIGIN`, cookie settings, SMTP settings, `N8N_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET`, `N8N_CALLBACK_SECRET`, `N8N_CALLBACK_BASE_URL`, `MEDIA_DIR`, and optional generation limits. |
| `frontend/.env` | Vite API base URL (`VITE_API_BASE_URL`, normally `/api`). |

Important details:

- Generate independent random values for `SECRET_KEY`, `N8N_ENCRYPTION_KEY`, `RUNNER_TOKEN`, `N8N_CALLBACK_SECRET`, and `N8N_WEBHOOK_SECRET`. `SECRET_KEY` and callback secret must be at least 32 characters; the webhook secret must be at least 16 characters.
- Keep the n8n encryption key stable: n8n uses it to decrypt its credential records. Use a long random value (32 or more characters) for it and for the runner token.
- Authentication tuning variables include `COOKIE_NAME`, `COOKIE_SECURE`, `COOKIE_SAMESITE`, `ACCESS_TOKEN_HOURS`, `REMEMBER_DAYS`, `OTP_TTL_MINUTES`, `OTP_MAX_ATTEMPTS`, `OTP_RESEND_COOLDOWN_SECONDS`, and `OTP_MAX_SENDS_PER_HOUR`.
- Generation tuning variables include `GENERATION_MAX_CONCURRENT` (default `1`), `GENERATION_MAX_PER_DAY` (`10`), `DISPATCH_TIMEOUT_SECONDS` (`15`), `STALE_DISPATCHED_MINUTES` (`10`), `STALE_RUNNING_MINUTES` (`45`), `SWEEPER_INTERVAL_SECONDS` (`30`), `MEDIA_DIR` (`media`), `MAX_IMAGE_MB` (`10`), `MAX_VIDEO_MB` (`300`), and `MAX_COMIC_PAGES` (`40`). `ASSESSMENT_DELAY_HOURS` defaults to `24`.
- `VELOURA_ENCRYPTED_CREDENTIALS` must be a Base64-encoded JSON array of n8n encrypted credential records compatible with the configured n8n encryption key. The template is only a placeholder; no usable credential bundle is included.
- The three Cloudflare `CF_ACCOUNT_*` values named in `docker-compose.yml` must match their workflow placeholders and be 32-character hexadecimal account IDs.
- Configure SMTP for the local email service or the Gmail API for the hybrid deployment. See [cloud email configuration](HYBRID-DEPLOYMENT.md#cloud-deployment).
- For local backend development, set `N8N_WEBHOOK_URL` to the active n8n production webhook, typically `http://localhost:5678/webhook/storyspark-generate`, and set `N8N_CALLBACK_BASE_URL` to an address reachable from the Docker containers, typically `http://host.docker.internal:8000`.
- For the all-Docker deployment, Compose sets the internal callback and webhook addresses automatically. `MEDIA_DIR` defaults to `backend/media` for a local backend; the `web` container uses its named media volume.
- Optional Piper tuning includes `VOICE_DIR`, `DEFAULT_VOICE`, `PREFER_HIGH_QUALITY`, `NORMALIZE_LOUDNESS`, `TARGET_RMS`, `MAX_GAIN_DB`, `SOFT_LIMIT`, `PAD_START_SECONDS`, `PAD_END_SECONDS`, `GAP_BETWEEN_SEGMENTS_SECONDS`, `DEFAULT_SENTENCE_SILENCE`, and `FADE_SECONDS`. Renderer paths can be set with `ASSETS_DIR`, `OUTPUT_DIR`, and `MUSIC_DIR`. The services provide defaults; inspect their service modules before overriding them.

## Run the application

### Full Docker deployment

1. Install Docker Desktop with Docker Compose support.
2. If `.env` does not already exist, copy `.env.example` to `.env`. Replace all required placeholders and configure the encrypted n8n credentials and provider account values above.
3. Build and start the full stack from the repository root:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d --build
```

4. Open `http://127.0.0.1:8000`. The n8n editor is at `http://127.0.0.1:5678`.

The first start builds the services, downloads configured Piper voice files, and imports the workflow/credentials into the n8n volume. This requires network access. The workflow must be active in n8n for generation requests to dispatch. The first-run credential and account placeholders must be replaced with real configuration before the `init` service can import the workflow credentials.

### Local development

Use the Compose services for PostgreSQL and generation dependencies, then run FastAPI and Vite locally. Configure the root and backend environment files as described above.

```powershell
# Repository root
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
docker compose up -d db n8n runner piper veloura-renderer-main
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt -r video-service\requirements.txt

# Backend (in a second PowerShell window)
Set-Location backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Frontend (in another PowerShell window)
Set-Location frontend
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Set `FRONTEND_ORIGIN=http://localhost:5173` in `backend/.env` for Vite development. The Vite server proxies `/api` to FastAPI.

`Start-StorySpark.ps1` starts the Compose dependencies and runs `website:app` locally on port `8000`; build the frontend first with `npm ci` and `npm run build`. Do not run that launcher alongside the full Compose `web` service because both use port `8000`.

## Tests and verification

For Phase 20, run `node checks/phase20_canvas.cjs` from the repository root. To test session recovery, build the frontend and serve the build at `http://127.0.0.1:4197`. With Chrome and `playwright-core` available, run `node checks/phase20_browser.cjs`. The browser test uses simulated accounts. See the [CI workflow](.github/workflows/lernova.yml) for the exact commands.

Run commands from the indicated directories:

```powershell
# frontend/
npm ci
npm test
npm run build

# backend/
..\.venv\Scripts\python.exe -m unittest discover -s tests -t . -v

# video-service/ (uses the backend/project Python environment)
..\.venv\Scripts\python.exe -m unittest discover -s . -p "test_*.py" -v

# repository root: validates Compose interpolation using the safe template
docker compose --env-file .env.example config --quiet
```

Unit tests and configuration validation do not prove that live Groq, NVIDIA, Cloudflare, SMTP, n8n, PostgreSQL, Piper voice downloads, or MP4 rendering work with your credentials and network. Test those integrations in an appropriately configured environment.

## Example media

The following samples ship with the frontend. The interface previews above use sample data.

![Sample story illustration](frontend/src/assets/garden.webp)

![Sample comic page](frontend/src/assets/lesson-comic.webp)

- [Sample motion-comic video (`WebM`)](frontend/src/assets/sample.webm)

## Data safety

Back up the PostgreSQL database **and** the media volume; database asset records alone do not contain the media bytes. Keep the `storyspark-recovery_database` volume and the Compose media volume when recreating containers. Protect `.env` files and n8n credential material, and never publish live provider keys.

For a PostgreSQL dump from PowerShell, with the Compose database running:

```powershell
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f /tmp/learnova.dump'
docker compose cp db:/tmp/learnova.dump .\learnova.dump
docker compose exec -T db rm -f /tmp/learnova.dump
```

Also archive the Compose media volume (`storyspark-recovery_media`) or, in local-backend mode, the configured `MEDIA_DIR`. Keep both backup parts off the host that runs the app. Before restoring, use an empty/test environment and verify the database dump and media files together.
