# Lernova hybrid deployment

The React site and FastAPI API run on Vercel using the same HTTPS origin. Neon stores accounts, stories, quizzes, and jobs. R2 stores private media and comic PDFs. Gmail API serves registration, password reset, and admin email verification. The Docker worker handles generation with the existing n8n and renderer. The previous local deployment can operate independently.

Use a separate Neon project and private R2 bucket. Restore an authorized database snapshot, upload and verify assets and PDFs under the application media prefix, and update the copied database references. Keep backups of the local database and originals. Do this before directing users to the new site.

## Cloud deployment

Configure Vercel with `CLOUD_LIBRARY=true`, `COOKIE_SECURE=true`, `FRONTEND_ORIGIN`, `SECRET_KEY`, `DATABASE_URL` (pooled Neon connection), `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, and `SMTP_FROM_EMAIL`. Store credentials in Vercel's secret settings. Use a Gmail refresh token authorized for `gmail.send`. Deploy from the repository root using `vercel.json`.

### Story suggestions and directions

To enable AI suggestions in the story editor, create a [Groq API key](https://console.groq.com/keys) and set it as a sensitive, server-side `GROQ_API_KEY` environment variable in the Vercel project. Select Production for the public site and Preview if you intend to test preview deployments. Leave `STORY_IDEAS_MODEL` unset to use the application default unless you need a different supported model. Keep the key out of Git and browser-exposed variables.

Redeploy the affected environment after changing the variable. Sign in, open **Create Story**, enter a new topic and click **Suggest stories**. Select a returned suggestion and check that the next step offers plot directions. Repeat with a manually entered title and lesson to exercise the custom brief. Both API routes use the same key. These checks can run with the Docker worker off and do not require submitting a story for generation.

## Docker worker

Run the existing n8n and media services first. Build the base image with `docker build -f deploy/Web.Dockerfile -t lernova-worker-base:local .`, then build the worker with `docker build -f .worker.Dockerfile --build-arg WORKER_BASE_IMAGE=lernova-worker-base:local -t lernova-cloud:worker .`.

Keep a private Docker environment file outside this checkout. Include the direct Neon connection as `DATABASE_URL`, the existing **local** PostgreSQL connection reachable from Docker as `LOCAL_DATABASE_URL`, the same R2 settings as Vercel, a fresh `SECRET_KEY`, a fresh `N8N_CALLBACK_SECRET`, and the existing `N8N_WEBHOOK_URL` and `N8N_WEBHOOK_SECRET`. Point the webhook URL at `127.0.0.1:5678` inside n8n's network namespace. Set `N8N_CALLBACK_BASE_URL=http://127.0.0.1:8000`, `CLOUD_WORKER=true`, and `MEDIA_DIR=/work`.

```powershell
docker run -d --name lernova-cloud-worker --restart unless-stopped --network container:n8n --env-file "$env:USERPROFILE/.lernova/worker.env" -v lernova-cloud-work:/work lernova-cloud:worker
```

The worker binds to n8n's internal loopback and requires a signed job token for callbacks. It leaves the original host callback listener available. Keep its persistent volume for in-flight uploads. If the n8n container is **recreated**, recreate the worker against the new container after active jobs finish. The shared namespace and callback port were verified with the current Veloura workflow.

With Docker off, signed R2 links keep existing cloud media available. Vercel declines new generation after the heartbeat expires. Monitor Neon compute usage while leaving Docker on since the worker also checks for pending uploads. Hosted credentials and live services are unnecessary for branch CI.
