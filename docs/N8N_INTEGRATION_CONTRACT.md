# StorySpark AI — n8n ⇄ FastAPI Integration Contract

**Contract version:** 2 (Phase 1 persistence + Phase 2 dispatch/webhook; the workflow file is `n8n/veloura.storyspark.json`)
**Audience:** whoever edits the n8n workflow, and whoever edits the backend. Both sides build to this file.
**Rule:** the browser never talks to n8n. Flow is `Frontend → FastAPI → n8n → FastAPI (callbacks)`.

Legend used below: **EXISTS** (in the Phase 1/2 code today), **M1** (delivered in Phase 3B milestone 1, with this file), **PLANNED** (later milestone, not yet written), **n8n** (must be built in the workflow).

---

## 1. What exists today vs. what must be built

Verified by reading the Phase 1 zip + Phase 2 patch source (not assumed).

| Area | Status | Notes |
|---|---|---|
| `POST /api/auth/*`, `GET /api/auth/me` | EXISTS | Cookie session (`storyspark_session`), CSRF header `X-Requested-With: StorySpark` on non-GET |
| `GET/POST /api/stories`, `GET/PUT/DELETE /api/stories/{id}` | EXISTS | Ownership from session only; other users get 404. PUT only while `status = draft` |
| Table `stories` (title, topic, age_group, learning_objectives, notes, status) | EXISTS | `status` is only ever `draft` today |
| Tables `generation_jobs`, `generation_job_events`, `story_assets` | **M1** | New tables, created by `create_all`; `stories` is not altered |
| `GET /api/stories/{id}/generation` (job, stage list, events, assets) | **M1** | Cookie auth + ownership |
| `POST /api/internal/n8n/jobs/{job_id}/progress` | **M1** | n8n → FastAPI |
| `PUT  /api/internal/n8n/jobs/{job_id}/assets/{kind}` | **M1** | n8n → FastAPI, raw binary |
| `POST /api/internal/n8n/jobs/{job_id}/complete` | **M1** | n8n → FastAPI |
| `POST /api/internal/n8n/jobs/{job_id}/fail` | **M1** | n8n → FastAPI |
| `GET /api/history`, `GET /api/stories/{id}/experience` | **Phase 1** | Cookie auth; reads DB + disk only (n8n not involved) |
| `GET /api/stories/{id}/media/{kind}?index=n[&download=1]`, `GET /api/stories/{id}/comic.pdf` | **Phase 1** | Ownership-checked file streaming (video supports Range) and PDF of story pages only |
| `POST /api/stories/{id}/generate` | **Phase 2** | Creates a `queued` job (idempotent while one is active). 202 = created, 200 = already active |
| Dispatcher, queue, stale-job sweeper (`generation_service.py`) | **Phase 2** | Starts jobs in n8n (limit `GENERATION_MAX_CONCURRENT`), fails silent jobs |
| `POST /api/internal/n8n/executions/fail` | **Phase 2** | Called by the n8n error handler (knows only the execution id); header `X-StorySpark-Secret` |
| n8n Webhook trigger, progress calls, upload calls, completion/failure calls | **Phase 2** | Built into `n8n/veloura.storyspark.json`; behaviour verified only with a mocked n8n (see docs/N8N_SETUP.md) |

---

## 2. Identifiers

- `story_id` — UUID of the row in `stories` (already exists).
- `job_id` — UUID of one generation request for a story. **Phase 2 behaviour:** a user-initiated retry after a failure creates a NEW job (fresh folder, old failure kept for diagnosis); `attempt` stays 1 (the column is kept for future automatic retries).
- Job statuses: `queued` → `dispatched` → `running` → `completed` | `failed` | `cancelled`.
- `Story.status` mirrors the job: `draft` → `queued` → `generating` → `completed` | `failed`. These are the only values the UI may show; nothing is invented.
- n8n must treat `job_id` and `attempt` as opaque and echo them via the callback URL and token (below). It must never accept a user id from anyone: **no user id or email is sent to n8n.**

---

## 3. FastAPI → n8n: start a job (Phase 2, implemented)

`POST {N8N_WEBHOOK_URL}` (n8n **Webhook** node, method POST, response mode **"Immediately"** so FastAPI is not blocked for the whole run).

Header: `X-StorySpark-Secret: <N8N_WEBHOOK_SECRET>` — configure the Webhook node with **Header Auth** and reject anything else.

Body (JSON):

```json
{
  "contract_version": 2,
  "job_id": "7b0f3a52-6c1e-4d3e-9a6a-2f1c0e8d9b11",
  "story_id": "e4c1a0b2-3d4f-4a55-8f0b-0a9d3c7b1e22",
  "attempt": 1,
  "title": "Ali and the Clean Park",
  "topic": "Keep the environment clean",
  "age_group": "5-7",
  "learning_objectives": ["Throw rubbish in the bin", "Care for shared places"],
  "notes": null,
  "callback": {
    "base_url": "http://host.docker.internal:8000",
    "token": "<64 hex chars>"
  }
}
```

Field rules (match the real Phase 2 validation in `story_schemas.py` / `story_options.py`):

| Field | Required | Rules |
|---|---|---|
| `title` | yes | 3–120 chars, single line |
| `topic` | yes | 3–300 chars (the form's "Learning topic / experience") |
| `age_group` | yes | `"5-7"` or `"7-11"` (the list lives in `story_options.py`) |
| `learning_objectives` | array | Each 3–200 chars. Today the backend requires 1–5 (see decision D2). **n8n must still accept an empty array.** |
| `notes` | optional | `null` or ≤1000 chars (the form's "Story preferences (optional)") |

Webhook response: `200` with any small JSON, e.g. `{"accepted": true}`. Anything other than 2xx makes FastAPI treat the dispatch as failed.

### Mapping to the existing `Input` node (implemented; decision D1 resolved)

| `Input` field | Value (webhook run) | Manual run (no webhook body) |
|---|---|---|
| `topic` | `body.topic` (the learning topic/experience) | original example text |
| `age_group` | `body.age_group` | original `7-11` |
| `learning_objective` | `body.learning_objectives` joined with `"; "`; if empty, `body.topic` | original sentence |
| `title`, `notes` | `body.title`, `body.notes` (new fields) | empty |
| `job_id`, `attempt`, `callback_base_url`, `callback_token` | from the body (new fields) | empty → every StorySpark node does nothing |

`Story Planner` is the only node that reads `Input` (verified). Its prompt gained two optional lines: the requested title (used as the story title, shortened to 6 words if longer) and the parent's preferences. No other prompt, model or node logic was changed. Note: n8n stores the Input node's values (including the per-job callback token) in its execution history; the token stops working when the job ends.

---

## 4. Authentication

| Direction | Mechanism |
|---|---|
| FastAPI → n8n | Shared secret header `X-StorySpark-Secret` (`N8N_WEBHOOK_SECRET`) checked by the Webhook node |
| n8n → FastAPI | `Authorization: Bearer <callback.token>` on every callback. Token = `HMAC-SHA256(N8N_CALLBACK_SECRET, "storyspark-job:{job_id}:{attempt}")`, hex |
| Browser → FastAPI | Existing httpOnly cookie session + `X-Requested-With: StorySpark` for non-GET |

FastAPI also accepts one n8n → FastAPI call authenticated by the shared secret instead of a job token: `POST /api/internal/n8n/executions/fail` with header `X-StorySpark-Secret: <N8N_WEBHOOK_SECRET>` and body `{"execution_id": "...", "node": "...", "message": "..."}`. It exists because n8n's Error Trigger knows the execution id but not the job id; FastAPI finds the active job by the `n8n_execution_id` that the first progress call stored. `401 invalid_secret` / `404 job_not_found` otherwise. Error text is passed through `log_safety.redact` (API keys, bearer tokens, long hex strings) before it is stored.

Properties of the callback token:
- It is valid only for one `job_id` **and** one `attempt`. A late call from an old attempt is rejected.
- Wrong token and unknown job both return the same `401 invalid_job_token`.
- The callback endpoints do **not** use cookies or the CSRF header; they are server-to-server only.
- Provider keys (Groq, Cloudflare) stay inside n8n credentials. **The three Groq keys currently written inside Code nodes must be rotated and moved to n8n credentials.**

`N8N_CALLBACK_SECRET` must be 32+ characters. Until it is set, every callback returns `503 callbacks_not_configured`.

---

## 5. Progress callbacks (n8n → FastAPI) — **M1**

`POST {callback.base_url}/api/internal/n8n/jobs/{job_id}/progress`

```json
{
  "stage": "images",
  "state": "started",
  "step": 3,
  "total_steps": 8,
  "message": "Drawing scene 3 of 8",
  "n8n_execution_id": "1234"
}
```

| Field | Required | Rules |
|---|---|---|
| `stage` | yes | One of `planning`, `script`, `characters`, `images`, `narration`, `comic`, `video` |
| `state` | yes | `started` or `completed` |
| `step`, `total_steps` | optional | 0–10000, `step ≤ total_steps`. Only send counts n8n really knows |
| `message` | optional | ≤200 chars; longer text is truncated |
| `n8n_execution_id` | optional | Send it on the first call so a failed run can be found in the n8n UI |

Behavior:
- First valid call moves the job `dispatched → running` and the story to `generating`.
- The backend stores the latest state per stage and appends an event row. **The UI shows only what n8n reported.** Progress is shown as "stages completed of 7" and the optional `step/total_steps`; there is no time-based or invented percentage.
- Stages may repeat (the workflow loops for redraws and retries); the latest call wins. Stages may overlap, because the workflow runs the character-reference branch and the scene-text branch in parallel.
- Every callback counts as a heartbeat for the stale-job sweeper (M2).
- Returns `200` with the job summary. `409 job_not_active` if the job already finished.

### Stage boundaries (implemented, verified against the workflow's connections)

Each row is a Code node `SS Progress: …` attached as a side branch (listed first and drawn above the real branches so n8n's v1 execution order runs it first). It reports and returns nothing, ignores HTTP errors and does nothing in manual runs.

| Source node (side branch) | Reports |
|---|---|
| `Input` | planning started |
| `Validation1` | planning completed, characters started, script started |
| `Build Character Reference Map` | characters completed |
| `Final Report` | script completed |
| `Split Scenes` | images started |
| `Verify All Scenes Generated` | images completed |
| `Merge Images + Narration` | comic started |
| `Add Opening Pages` | comic completed, narration started (narration = opening TTS + segment TTS; `Piper Scene TTS` is disabled in the workflow) |
| `Piper Segment TTS` | narration completed, video started |
| `SS Build Uploads` (after `Render Video`) | video completed |

---

## 6. Media uploads (n8n → FastAPI) — **M1**

`PUT {callback.base_url}/api/internal/n8n/jobs/{job_id}/assets/{kind}?index={n}`

- Header `Authorization: Bearer <token>` and a correct `Content-Type`.
- **Body is the raw file** (in n8n HTTP Request: *Body Content Type = "n8n Binary File"*, choose the binary property). No multipart, no base64, no JSON wrapper.
- One call per file. Calling again for the same `(kind, index)` replaces the earlier file (safe to retry).

| `kind` | `index` | Allowed `Content-Type` | Max size (default) | Meaning / source in the workflow (verified in the workflow JSON) |
|---|---|---|---|---|
| `scene_image` | 1…40 = scene number | `image/jpeg`, `image/png`, `image/webp` | 10 MB | Each scene picture: binary `image` of the items of `Verify All Scenes Generated` |
| `cover` | omit / 0 | same as above | 10 MB | **Optional.** Only send it if n8n deliberately picks a different picture. If omitted, the app uses scene image 1 for "Get Curious" (no duplicate file is stored) |
| `intro_page` | 1…n | `image/jpeg` only | 10 MB | Items of `Add Opening Pages` whose `json.page_kind` is `meet_the_characters` or `todays_adventure` (binary `data`); index = `json.page_number` (1, 2). Archive/video only, **never in the recap or PDF** |
| `comic_page` | 1…40 | `image/jpeg` only | 10 MB | Items of `Add Opening Pages` whose `json.page_kind` is `comic` (binary `data`); **index = `json.page_number` − number of intro pages** (the node shifts story pages by +2), so story pages are numbered 1…N |
| `video` | omit / 0 | `video/mp4` | 300 MB | Binary `video` from `Render Video` (the intro pages stay inside the video) |

Rules enforced by the backend:
- The file's real bytes must match the declared type (JPEG/PNG/WebP/MP4 signature check). Mismatch → `415 content_mismatch`.
- Size limit is enforced while streaming (`413 too_large`). Unknown `kind` → `400`, bad `index` → `400`.
- The server chooses the file name and location: `MEDIA_DIR/{user_id}/{story_id}/{job_id}/…`. Client file names are never used, so there is no path to tamper with.
- Allowed only while the job is `dispatched` or `running`.
- `comic_page` (and `intro_page`) numbers must be **contiguous from 1** in reading order. This resolves decision D3: the intro pages and the story pages are separate kinds, each numbered from 1, so they can never collide.
- Pages are JPEG only (that is what `Comic Page Layout`, `Add Bubbles and Captions` and `Add Opening Pages` produce); the PDF embeds the stored bytes unchanged.
- **Requires Testing:** the order of the `Verify All Scenes Generated` items must equal the scene order (the workflow merges parallel branches). If it does not, sort by the scene number in the item's JSON before assigning `index`.

---

## 7. Completion and failure — **M1**

### Complete
`POST /api/internal/n8n/jobs/{job_id}/complete`
```json
{ "scene_count": 8, "page_count": 10, "video_duration_seconds": 142.5, "warnings": ["scene 4 redraw limit reached"] }
```
All fields optional (`page_count` = number of **story** pages, i.e. `comic_page` uploads). Add `content` to persist the story text the app screens need (all keys optional, unknown keys are dropped, nothing is invented when absent):
```json
{ "content": {
    "curiosity_question": "…", "final_answer": "…", "key_facts": ["…"], "learning_objectives": ["…"],
    "characters": [{ "name": "…", "role": "…", "description": "…" }],
    "scenes": [{ "scene_number": 1, "text": "…" }] } }
```
Sources in the workflow (from the `Story Planner` output schema and `Validation1`): `curiosity_question` ← `adventure_question`, `final_answer` ← `final_answer`, `key_facts` ← `key_facts`, `learning_objectives` ← `learning_objectives`, `characters` ← `character_bible[].name/role/description`. `scenes` is optional: the node that holds final scene text is `Final Report.storytelling`, but its inner fields were not verified, so map it only after inspecting one real execution. Limits: question 300 chars, answer 500, 6 facts × 300, 6 characters, 40 scenes × 1500 chars.

Send this **only after** all uploads succeeded. The backend verifies: a `video` exists, at least one `comic_page` exists, page numbers are contiguous, and `page_count` (if sent) matches. Otherwise `409 incomplete_assets` with the reason, and the job stays `running` so n8n can upload the missing file and call again. Calling `complete` twice is safe (second call returns the completed job).

### Fail
`POST /api/internal/n8n/jobs/{job_id}/fail`
```json
{ "stage": "video", "code": "render_timeout", "message": "Video rendering timed out.", "retryable": true }
```
`code` is `a-z0-9_`, ≤40 chars; `message` ≤300 chars and is shown to the user, so it must be plain English and must **not** contain provider names, keys, URLs or stack traces. `retryable` tells the M2 dispatcher whether an automatic retry is allowed (limit `max_attempts`). Calling `fail` twice is safe. After `complete`, `fail` returns `409`.

### If n8n crashes and never calls back
The workflow's Settings → Error Workflow cannot know the `job_id` by itself, so the backend does not rely on it. **PLANNED M2:** a sweeper marks a job `failed` with `code = timeout` when no callback arrived for `GENERATION_STALE_MINUTES` (default 60; the video render alone can take up to the workflow's 30-minute timeout). The user never sees a job stuck forever.

---

## 8. Browser-facing status — **M1**

`GET /api/stories/{story_id}/generation` (cookie auth, owner only; others get `404`)

```json
{
  "job": {
    "id": "…", "status": "running", "attempt": 1, "current_stage": "images",
    "stages": [{"stage": "planning", "state": "completed"}, {"stage": "script", "state": "completed"}, {"stage": "characters", "state": "completed"}, {"stage": "images", "state": "started"}, {"stage": "narration", "state": "pending"}, {"stage": "comic", "state": "pending"}, {"stage": "video", "state": "pending"}],
    "stages_completed": 3, "stages_total": 7, "step": 3, "total_steps": 8, "message": "Drawing scene 3 of 8",
    "error": null, "created_at": "…", "started_at": "…", "finished_at": null, "last_update_at": "…"
  },
  "events": [{"stage": "planning", "state": "started", "step": null, "total_steps": null, "message": null, "at": "…"}],
  "assets": [{"kind": "comic_page", "index": 1, "content_type": "image/jpeg", "size_bytes": 412345}]
}
```
`job` is `null` when the story has never been generated. File paths and the n8n execution id are never returned.

---

## 8b. Library endpoints used by the app (Phase 1)

All need the session cookie; ownership comes from the cookie, never from the URL. Another user's story/file and a non-existent one both return `404`; signed-out returns `401`. Only the story's **latest completed** job is served.

| Endpoint | Returns |
|---|---|
| `GET /api/history?limit=&offset=` | `{items:[{story, completed_at, cover_url, has_video, page_count}], total}` — the caller's stories that were sent for generation (running, failed or completed), newest first; only completed ones have `cover_url`, `has_video` and `page_count`; never-generated drafts are not listed |
| `GET /api/stories/{id}/experience` | `{story, completed_at, curious_image_url, content, warnings, assets:{cover, scene_images[], intro_pages[], comic_pages[], video:{url, download_url,…}, pdf_url}}`; `404 not_generated` if no completed job |
| `GET /api/stories/{id}/media/{kind}?index=n` | The file (`cover`, `scene_image`, `intro_page`, `comic_page`, `video`). `download=1` adds `Content-Disposition: attachment`. HTTP Range supported (seeking) |
| `GET /api/stories/{id}/comic.pdf` | PDF of `comic_page` files only, in order. `404 no_pages`, `404 file_missing`, `409 pdf_unavailable` |

URLs in these responses start with `/api/…` (same origin through the Vite proxy), so `<img src>` and `<video src>` work with the cookie.

---

## 9. Queueing, concurrency, retries (backend policy; implemented in Phase 2)

- **Accepting** a request, **queueing** it, and **running** it are separate. Many requests may be accepted; only `GENERATION_MAX_CONCURRENT` (default **1**) are running at once, because the free Groq/Cloudflare tiers and the video renderer are limited. This is configurable, not a promise of parallelism.
- Per-user limit: one active job (`queued`/`dispatched`/`running`) at a time; a second request returns `409`.
- Retries: user-initiated (the "Try again" button) and always a new job (see §2). Duplicate `complete`/`fail` callbacks are idempotent.
- Limits: one active job per user (`409 generation_active`), one per story (a repeat request returns that job), `GENERATION_MAX_PER_DAY` (default 10, `429 daily_limit`), `409 already_generated` for completed stories, `503 generation_not_configured` until the three N8N_* variables are set.
- Dispatch failures are recorded on the job: `n8n_unreachable`, `n8n_webhook_not_found` (workflow inactive / wrong URL), `n8n_rejected_secret`, `n8n_error`.
- Stale jobs: a background loop (every `SWEEPER_INTERVAL_SECONDS`) fails `dispatched` jobs silent for `STALE_DISPATCHED_MINUTES` (default 10; code `n8n_no_start`) and `running` jobs silent for `STALE_RUNNING_MINUTES` (default 45, longer than the 30 min Render Video timeout; code `stale_job`), then starts queued jobs. It also restarts the queue after a backend restart.
- Isolation: every job writes only under its own `user_id/story_id/job_id` folder. n8n holds no shared files or static data (confirmed from the workflow JSON), so two executions do not collide inside n8n.
- **Requires Testing:** whether `video-service` and `piper` handle two simultaneous requests, and n8n memory use with several 100 MB videos in flight. Keep concurrency at 1 until measured.

---

## 10. Errors the n8n side can see

| Status | `detail.code` | Meaning |
|---|---|---|
| 401 | `invalid_job_token` | Wrong token, wrong attempt, or unknown job |
| 503 | `callbacks_not_configured` | `N8N_CALLBACK_SECRET` missing/short in `backend/.env` |
| 409 | `job_not_active` | Job already completed/failed/cancelled (or not yet dispatched) |
| 409 | `incomplete_assets` | `complete` called before required uploads |
| 400 | `invalid_kind` / `invalid_index` | Bad upload target |
| 415 | `unsupported_type` / `content_mismatch` | Wrong Content-Type or file bytes |
| 413 | `too_large` | Over the size limit |
| 422 | `validation_error` | Body failed validation (`detail.fields` names the field) |

Error body shape (same as the rest of the API): `{"detail": {"code": "...", "message": "..."}}`.

---

## 11. Environment variables (backend/.env; names only, never commit values)

```
N8N_CALLBACK_SECRET=         # 32+ chars: signs the per-job callback tokens
N8N_WEBHOOK_SECRET=          # 16+ chars: header secret FastAPI -> n8n webhook, and n8n error handler -> FastAPI
N8N_WEBHOOK_URL=             # n8n PRODUCTION webhook URL, e.g. http://localhost:5678/webhook/storyspark-generate
N8N_CALLBACK_BASE_URL=       # how n8n reaches this API, default http://host.docker.internal:8000
MEDIA_DIR=media              # relative paths are anchored to backend/; absolute (D:/StorySparkMedia) also fine
MAX_IMAGE_MB=10   MAX_VIDEO_MB=300   MAX_COMIC_PAGES=40
GENERATION_MAX_CONCURRENT=1  GENERATION_MAX_PER_DAY=10  DISPATCH_TIMEOUT_SECONDS=15
STALE_DISPATCHED_MINUTES=10  STALE_RUNNING_MINUTES=45   SWEEPER_INTERVAL_SECONDS=30
```
(all except the three secrets/URL have defaults.)

Networking note: n8n runs in Docker and calls the backend on the Windows host. `uvicorn app.main:app --reload --port 8000` listens on `127.0.0.1` only, which a container cannot reach through `host.docker.internal`. To test callbacks from n8n the backend must listen on `0.0.0.0` (add `--host 0.0.0.0` to your own start command; Windows Firewall may ask once). Only do this on a trusted network; the callback endpoints are protected by the per-job token.

---

## 12. Open decisions

- **D1** Which story field drives the workflow `Input.topic` (title vs. learning topic), see §3.
- **D2** The code currently makes *learning objectives* mandatory (at least one) and only *Story preferences* optional. If you consider two fields optional, objectives must become optional in a later change; this contract already allows an empty array.
- **D3** RESOLVED in v2: intro pages and story pages are separate kinds (`intro_page`, `comic_page`), each numbered from 1. n8n computes `comic_page index = page_number − intro count`.

## 13. Contract change rule

Any change to a path, field name, enum or limit above requires updating this file first, bumping `contract_version`, and telling both sides.
