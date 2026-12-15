# StorySpark AI — where data lives, what survives, how to back it up

PostgreSQL and generated media are stored locally by default. The configured workflow may send story-generation prompts and related content to external providers such as Groq and Cloudflare, and send account emails through the configured SMTP provider. No cloud storage is used by this setup; provider-side processing and retention follow each provider's policies. Data survives normal restarts of the app, Docker and n8n, but it is only available while this computer (and the backend + database containers) are running.

## What is stored where

| Data | Location | Survives restart of… |
|---|---|---|
| Users, stories (title, topic, age group, objectives, status), generation jobs, story text (`generation_jobs.result.content`), asset records (`story_assets`) | PostgreSQL in Docker, named volume **`storyspark-recovery_database`** (Compose service `db`) | app, Docker Desktop, the PC. **Lost if the volume is deleted** (`docker compose down -v`, "Clean / Purge data" in Docker Desktop, `docker volume rm`) |
| MP4, scene images, intro pages, comic pages | Files under **`MEDIA_DIR`** — by default `<project>/backend/media/<user_id>/<story_id>/<job_id>/` | everything, as long as the folder is not deleted |
| Browser | Nothing important. Login cookie only. Clearing the browser loses no stories | — |
| n8n | Only temporary execution data. The app never reads it back; n8n can be wiped without losing stories that were already saved | — |

The database stores, for every file, its owner (`user_id`), story (`story_id`), job, kind, index, content type, size and the relative path. **The database row and the file on disk must both exist.** If a file is deleted from `media/`, the story stays listed but that file returns `404 file_missing` (logged by the backend).

A relative `MEDIA_DIR` is now anchored to the `backend/` folder, so it does not matter which folder you start `uvicorn` from. For extra safety you may set an absolute path in `backend/.env`, e.g. `MEDIA_DIR=D:/StorySparkMedia`. If you change it, **move the existing files** to the new location first.

## Not available when…
- The laptop is off/asleep, Docker/PostgreSQL is stopped, or the backend is not running: nobody can open stories (the app does not host a cloud copy of its stored records and media).
- Another computer wants access: not supported by this local setup.

## Backup (do this regularly; a disk failure loses everything otherwise)
Both parts are needed: the **database dump** and the **media folder**.

```powershell
$Project = "<PATH-TO-YOUR-STORYSPARK-PROJECT>"      # folder containing backend\, frontend\, docs\
$Stamp   = Get-Date -Format "yyyyMMdd-HHmmss"
$Dest    = "<PATH-TO-BACKUP-FOLDER>\storyspark-$Stamp"
New-Item -ItemType Directory -Path $Dest | Out-Null

# 1) Database. Dump INSIDE the container, then copy it out. (Do NOT use '>' redirection in Windows PowerShell: it re-encodes binary data and corrupts the dump.)
docker exec storyspark-db sh -c "pg_dump -U storyspark -d storyspark -Fc -f /tmp/storyspark.dump"
docker cp storyspark-db:/tmp/storyspark.dump "$Dest\storyspark.dump"
docker exec storyspark-db rm /tmp/storyspark.dump

# 2) Generated files (use your MEDIA_DIR if you changed it)
robocopy "$Project\backend\media" "$Dest\media" /E /R:1 /W:1
```
(robocopy exit codes 0–7 mean success.) Restore = start an empty database container, `docker cp` the dump in and run `pg_restore -U storyspark -d storyspark --clean --if-exists /tmp/storyspark.dump`, then copy the `media` folder back. Practise a restore once on a spare copy before you need it.

## Rules that protect your data
- Never run `docker compose down -v` or purge Docker volumes.
- Do not delete or rename `backend/media/`.
- Keep `.env`, `backend/.env` out of Git and out of shared zips (they hold passwords).
- Deleting a story in the app removes its database rows but currently **does not delete its files** (cleanup is planned for a later phase), so media can grow; it never deletes other users' data.

## Verify persistence at any time
`python -m app.tools_verify_persistence seed` → restart services → `… check` → `… cleanup` (see the file's header). It uses two throw-away accounts and removes only those.


## Final architecture (guided story experience)

```
Browser (React, Vite)  --cookie-->  FastAPI  --reads-->  PostgreSQL (docker volume storyspark-recovery_database)
  /history                           /api/history                 users, stories, generation_jobs, story_assets
  /stories/:id/learn                 /api/stories/:id/experience  (+ job.result.content: question, characters, ...)
   step 1 Get Curious                /api/stories/:id/media/...   --streams-->  MEDIA_DIR (default backend/media)
   step 2 Watch the Story            /api/stories/:id/comic.pdf   (built from the stored story-page JPEGs on request)
   step 3 Remember the Story
n8n (docker) --uploads files and story text once, at the end of a run--> FastAPI --> MEDIA_DIR + PostgreSQL
```
- The browser never receives a file path. Every picture, video and PDF is requested through an authenticated route that checks the signed-in user's id; another user's story or file answers 404.
- Opening or re-opening a story only **reads** the database and `MEDIA_DIR`. It never calls n8n and never regenerates anything.
- Other folders on this PC that may hold copies of generated files: `%USERPROFILE%\video-output` (written by the `video-service` container; the backend does not use it) and the n8n volume `storyspark-recovery_engine` (execution history; turn off "Save successful production executions" to stop it growing). The StorySpark copy in `MEDIA_DIR` is the one the application uses.
- Deleting a story removes its database rows but **not** its files (deliberately non-destructive); orphaned files can be removed by hand after a backup.
- App database and media storage are on this computer. Configured external providers may process data sent by generation and email workflows.
