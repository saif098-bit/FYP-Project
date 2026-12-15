# Lernova AI Admin Portal

The portal is part of the existing Lernova AI site. It uses the same sign-in, PostgreSQL database, and story-generation history.

## Authorize the first administrator

Use an account reserved for administration. Lernova AI uses the configured SMTP service to send a separate six-digit code for each administrator sign-in.

To create an administrator whose email is not registered, use the invitation command from PowerShell on the Lernova AI host. Replace the example email with the administrator's address.

```powershell
Set-Location '%USERPROFILE%\Desktop\storyspark-phase1\storyspark'
docker start storyspark-db
Set-Location backend
..\.venv\Scripts\python.exe -m app.tools_admin "your-email@example.com" --invite
```

The account owner opens [Forgot password](http://127.0.0.1:8000/forgot-password), requests a code, and chooses a password on the site. They then open [Admin sign-in](http://127.0.0.1:8000/admin/sign-in), enter their email and password, and confirm the separate code sent for that sign-in. The first successful sign-in verifies the account email. Passwords are stored as bcrypt hashes in PostgreSQL. Existing verified accounts can be promoted using the same command without `--invite`. The `--create` option creates an account with a hidden local password prompt.

After verification, administrators land on the [Admin overview](http://127.0.0.1:8000/admin) from either sign-in page. The learner workspace has an Administration shortcut for signed-in administrators.

Only a server operator who can run the command with the configured database connection can grant administration. Promotion revokes prior sessions for the account. The portal can deactivate or reactivate regular accounts. Both actions revoke existing sessions and write an audit record. Administrator accounts are protected from the status control. Across all admin pages and direct media requests, FastAPI checks the caller's current role and the signed session's email verification.

In **Settings → Change password**, enter the current password and confirm a replacement. Lernova AI records the change and signs that administrator out on all devices. Sign in again with the new password and a new email code. The password change and email sign-in use the existing database tables.

## Start Lernova AI

With Docker Desktop running, use the existing launcher from PowerShell.

```powershell
Set-Location '%USERPROFILE%\Desktop\storyspark-phase1\storyspark'
.\Start-StorySpark.ps1
```

If you edit the frontend and want FastAPI to serve the updated production bundle, run this from the project root before starting the site.

```powershell
Push-Location frontend
npm ci
npm run build
Pop-Location
```

## Portal data

| Section | What it shows |
|---|---|
| Overview | Registered accounts, verified and enabled accounts with a recorded sign-in in the last 30 days, completed stories, stories with completed-job videos or comics, generation request counts, recent registrations and recent jobs. Date charts use UTC. The media trend counts jobs that produced that media. |
| Users | Paginated account search and date/status filters. Open a regular account to edit its name and email, reset its password, see verification status and activity, manage access, and follow its stories and generation requests. Changing an email requires the user to verify the new address; password changes revoke existing sessions. Account changes send a security email to the previous verified address for email changes, or the user's verified address for other changes. Delivery failures are shown to administrators without undoing account updates; pending alerts are recovered at application startup, and messages never include passwords. Administrator accounts remain protected. |
| Stories | Paginated search and filters, objectives, saved characters and scenes, and protected media from the latest completed job. Story content is view-only. |
| AI Generations | Jobs, known callback stages, current status, attempts, timestamps, safe failure summaries and saved n8n execution IDs. Stage filters match stored callbacks, current stage and failure stage. |
| Content Analytics | Topics, age groups, objectives and saved materials across generated content. Quiz counts and recorded activity outcomes use existing records. |
| System | FastAPI and database check, n8n readiness probe, most recent workflow callback, queue and recent generation failures. The readiness probe does not start a generation. |
| Activity Logs | Administrator role and account-status changes, plus workflow events already recorded by the application. |
| Settings | Administrator account details, password changes, and the default overview period for the current browser. |

The notification menu shows recorded generation failures from the last seven days. Older sign-ins predate the tracking column and can only count as active after the next verified sign-in. Provider usage, full application logs, and separate quiz-agent execution telemetry require data that Lernova AI currently does not collect. Sensitive error details remain outside the portal.

HTML OTP and account-change emails include the shared horizontal logo as an inline PNG, with a plain-text alternative. Keep `frontend/src/assets/logo-horizontal.png` available to the backend deployment.

## Database change

Startup applies an additive PostgreSQL migration. It extends `users` with `role`, `is_active`, `session_version` and `last_login_at`, validates role values and adds the `admin_audit` table. SQLAlchemy creates the `admin_account_notifications` outbox table at startup. Existing users default to enabled regular accounts. The CLI also runs the migration, so it can be used before the first application start.

## Source files

| Change | Path |
|---|---|
| New | `backend/app/admin_models.py`, `backend/app/admin_queries.py`, `backend/app/routers/admin.py`, `backend/app/tools_admin.py` |
| New | `backend/tests/admin_portal_http.py` |
| New | `frontend/src/admin/AdminPortal.tsx`, `frontend/src/admin/Management.tsx`, `frontend/src/admin/Insights.tsx`, `frontend/src/admin/data.ts`, `frontend/src/admin/ui.tsx`, `frontend/src/admin/admin.css` |
| Updated | `backend/app/main.py`, `backend/app/models.py`, `backend/app/schemas.py`, `backend/app/security.py`, `backend/app/routers/auth.py` |
| Updated for email verification | `backend/app/otp.py`, `backend/app/emailer.py`, `backend/app/tools_admin.py`, `backend/tests/admin_portal_http.py` |
| Updated for account-change security notifications | `backend/app/admin_models.py`, `backend/app/main.py`, `backend/app/routers/admin.py`, `backend/app/emailer.py`, `backend/tests/test_admin_account_email.py`, `backend/tests/admin_portal_http.py`, `frontend/src/admin/Management.tsx`, `frontend/src/admin/data.ts` |
| Updated for Lernova AI logo and email branding | `backend/app/emailer.py`, `backend/tests/test_admin_account_email.py`, `frontend/public/learnova-logo.svg`, `frontend/public/learnova-mark.svg`, `frontend/public/storyspark-mark.svg` (legacy URL), `frontend/public/favicon.png`, `frontend/public/favicon-32.png`, `frontend/public/apple-touch-icon.png`, `frontend/public/og-image.png`, `frontend/src/assets/logo-horizontal.png`, `frontend/src/assets/logo-mark.png`, `frontend/src/components/Logo.tsx`, `frontend/src/styles/product.css`, `frontend/index.html` |
| Updated n8n harness tests only | `backend/tests/n8n_node_harness.js`, `backend/tests/test_n8n_workflow.py` |
| Updated | `frontend/src/App.tsx`, `frontend/src/types/index.ts`, `frontend/src/pages/LoginPage.tsx`, `frontend/src/components/AppLayout.tsx` |
| Updated for email verification | `frontend/src/api/auth.ts`, `frontend/src/admin/Insights.tsx` |
| Updated for administrator landing | `frontend/src/components/RouteGuards.tsx`, `frontend/src/styles/app.css` |
| Documentation | `docs/ADMIN_PORTAL.md`, `PROJECT_STATUS.md` |

The production frontend bundle is generated by Vite. The existing database settings, media paths, n8n workflow export and provider credentials require no changes for the portal.
