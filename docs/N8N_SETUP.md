# n8n setup for StorySpark generation (Phase 2)

The original `veloura.json` is **not modified**. Import the new file `n8n/veloura.storyspark.json`; it becomes a second workflow, "veloura - StorySpark". Keep the original as a backup.

## What changed in the workflow (79 → 94 nodes; 2 original nodes edited, nothing else)
| Change | Why |
|---|---|
| New trigger `StorySpark Webhook` → `Input` (the manual trigger is kept) | the backend starts jobs by webhook; manual test runs still work and use the old example values |
| `Input` now reads the webhook body (topic, age group, objectives, title, notes, job id, callback URL/token); falls back to the original values only when there is no webhook body | the user's real inputs reach the pipeline |
| `Story Planner` prompt: two optional lines (requested title, parent's preferences) | title/preferences were not used anywhere; `Story Planner` is the only node that reads `Input` |
| 9 `SS Progress: …` nodes (side branches, leaf nodes) | live stage reporting; cannot alter or fail the pipeline |
| `SS Build Uploads` → `SS Upload File` → `SS Finish` after `Render Video` | stores scene images, intro pages, story pages and the MP4 in StorySpark, then marks the job complete with the story text |
| `SS Error Trigger` → `SS Report Failure` | tells StorySpark when an execution crashes |
No prompt/model/logic of the story, image, narration or video steps was changed.

## Steps
1. **Backend `.env`** (names only; see `backend/.env.example`): `N8N_CALLBACK_SECRET` (32+ chars), `N8N_WEBHOOK_SECRET` (16+ chars), `N8N_WEBHOOK_URL`, `N8N_CALLBACK_BASE_URL`. Restart the backend. Start it with `--host 0.0.0.0` so the n8n container can reach it through `host.docker.internal` (Windows Firewall may ask once).
2. **Import**: n8n → Workflows → ⋯ / Import from file → `n8n/veloura.storyspark.json`.
3. **Credential**: Credentials → New → *Header Auth*. Name **`StorySpark n8n Secret`**, Header name **`X-StorySpark-Secret`**, Value = the same string as `N8N_WEBHOOK_SECRET`. Open the nodes **StorySpark Webhook** and **SS Report Failure** and select this credential. Check that the existing Groq/Cloudflare credentials on the original nodes are still selected.
4. **Callback address**: in **SS Report Failure** the URL is `http://host.docker.internal:8000/api/internal/n8n/executions/fail`. Change host/port if your backend is reachable differently (it must match `N8N_CALLBACK_BASE_URL`).
5. **Error workflow**: Workflow settings (⋯ → Settings) → *Error workflow* → choose **this same workflow** ("veloura - StorySpark"). Without it, crashes are still detected, but only after the stale timeout (10–45 min) and without the failing step name.
6. **Activate** the workflow (toggle top right). The *production* webhook URL is `http://<n8n address>/webhook/storyspark-generate`; put exactly that in `N8N_WEBHOOK_URL`. The *test* URL (`/webhook-test/…`) only works while the editor is listening and must not be used. From the Windows host this is normally `http://localhost:5678/webhook/storyspark-generate` **if** n8n's port 5678 is published to the host: confirm in Docker Desktop (this could not be verified from the supplied files; `docker-compose.yml` only defines the database).
7. **Rotate the Groq keys** that are written inside Code nodes of the original workflow (they are in your uploaded file) and move them to n8n credentials. This was not changed here.

## Test without n8n, then with n8n
- Without n8n (fake n8n): `python -m app.tools_verify_generation run` (header of that file explains the temporary `.env` values), restart services, `… check`, `… cleanup`.
- With n8n: create a story in the app → *Generate story*. Watch the card change Waiting → Generating → Ready. In n8n, the execution should show the new nodes in green. If it stays "Waiting to start" for 10 minutes the job is marked failed with code `n8n_no_start`.

## Not verified (needs your machine)
n8n's real execution order of the side branches (if wrong, progress events arrive late, nothing else breaks); `$execution.id` and `this.helpers.httpRequest` inside your n8n version's Code nodes (the workflow already uses `httpRequest`); binary upload by the HTTP Request node of a large MP4; the Error Trigger on its own workflow; credential selection after import; the real MP4 type returned by `video-service` (the backend requires a real MP4 signature).
