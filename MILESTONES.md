# Lernova verification milestones

These branches build on the existing application at a8ef4d7. Each commit adds a reviewable checkpoint and reruns the earlier checks. This is a retrospective engineering review, not the original development chronology.

Use the [Actions history](https://github.com/saif098-bit/FYP-Project/actions/workflows/lernova.yml) to inspect individual commits. The verification job uses disposable data and no production credentials. It never generates paid stories. A successful push to main also triggers the separate Vercel release job described in Phase 17.

### 01 · Establish a repeatable source review

Check project entry points, JSON syntax, excluded runtime files and common credential patterns. Run `python checks/source.py` locally.

### 02 · Verify story ownership against PostgreSQL 16

Create the schema in a disposable PostgreSQL service. Save one synthetic story, check its owner, verify the foreign key rejects an unknown owner, and roll back.

### 03 · Check authentication and package the branded email templates

Verify password and OTP handling, token purpose and expiry, and inline branding with mocked SMTP. No email leaves CI.

### 04 · Exercise FastAPI contracts and learning content validation

Start the FastAPI lifespan against CI PostgreSQL. Check health, session requirements, CSRF and validation errors, idea and direction endpoints, dispatch rules, PDF helpers and quizzes.

### 05 · Bring in the redesigned learner interface and test the production build

Install locked frontend dependencies, run the experience tests and TypeScript checks, then build the site and confirm the new logo and locally hosted typography are packaged.

### 06 · Validate the sanitized Veloura v16.3 workflow and comic crops

Check the v16.3 graph, seven model gateways, input limits and image selection using synthetic data. The inactive template in n8n/veloura-v16.3.template.json needs credential bindings and Cloudflare account IDs before use. The older veloura.storyspark.json remains the compatibility fixture used by the original harness. No workflow is imported or activated.

### 07 · Test renderer motion and decode a synthetic MP4

Run camera and facial animation tests. Feed a generated panel and test tone to the actual renderer and decode H.264 video and AAC audio with FFmpeg. This checks media processing without live narration or user content.

### 08 · Exercise the redesigned administration portal over HTTP

Run the admin suite on a loopback server with an isolated PostgreSQL schema and a simulated email inbox. Check role boundaries, admin verification, account notifications, metrics and access to fixture media.

### 09 · Verify private stories across learner sessions and exercise callback contracts

Serve the built site in FastAPI TestClient, sign in as two synthetic readers and verify draft ownership, persistence and deletion. Separately run the legacy n8n code-node harness against a simulated callback server.

### 10 · Document the review path and verify the mobile story editor in Chrome

Validate the Compose configuration with placeholder values only. Launch the frontend preview in a temporary process and drive the mobile editor from a suggested title to an edited story brief with plot and setting. Only mocked suggestion requests are allowed. No deployment or provider calls.

### 11 · Connect the cloud library and local generation worker

Validate fresh and stale worker heartbeats, cloud queue handoff, Gmail transport fallback, and private callback isolation. The [hybrid deployment guide](HYBRID-DEPLOYMENT.md) covers hosted services and local worker startup.

### 12 · Refine the landing page and personalize learner activities

Build the frontend and test six Chrome viewport widths. Verify landing navigation and the original story editor, then exercise group setup, story-first ordering, personalized scenarios, clue-assisted retries, per-learner answer persistence, and legacy quizzes. Feed fixtures through the Veloura planner validator and quiz builder to check the two story questions and three detailed everyday challenges. Provider calls and live workflow publication are outside this run.

### Scenario readability follow-up

The `fix/natural-scenario-paragraphs` branch renders each everyday setup as one continuous paragraph. Display names use the shortest distinct leading part of the entered learner names. Consecutive sentences with the same learner marker use gender-neutral pronouns, while saved learner identities and question text retain their original values.

The inactive authoring template requests a coherent paragraph with relevant details, a clear decision and fewer repeated learner markers. Frontend regression tests cover long names, shared first names, Unicode names, possessives, older scenarios and the example reported during review. The Chrome fixture checks one, two and three learners, mobile and desktop layouts, answer persistence, clues and retries. These checks use saved or synthetic text.

Readability guidance informed the use of familiar wording and short connected sentences. See [NN/g on readability and comprehension](https://www.nngroup.com/articles/legibility-readability-comprehension/). The paragraph and short-name conventions reflect the project review requirements.

### 13 · Apply the supplied Lernova v3 logo kit

Use the supplied vector wordmark throughout the shared website logo and its reversed variant on the dark administrator sidebar. Replace browser icons, app icons, social artwork and compatibility image paths with the supplied artwork. The shared email shell embeds the matching PNG in registration, password reset, administrator OTP and account-change messages.

Verify logo proportions, loading and layout on the landing page, sign-in, registration, dashboard and admin portal at four screen widths. Compose all four email types with mocked delivery and verify the embedded artwork. The cumulative run also exercises the scenario paragraph and short-name changes from the preceding follow-up. Generation and real email delivery are excluded from these checks.

### 14 · Visual review and selective redraw

Compare each scene with its cast, action and setting. Retry incomplete reviews independently. Carry the scene ID, observed issue and requested correction into each edit. When attempts run out, record warnings for the selected image.

### 15 · Character continuity and verified delivery

Each image request uses the corresponding character references in scene order. The first edit can use the existing image and up to two character references. A three-character repair or identity correction uses all original characters in a fresh composition. Automated checks cover reordered casts, prompt length and the references attached to each attempt. They cannot measure artistic quality.

Cloud jobs remain in progress until R2 confirms the media and PDF. The worker retries temporary database name-resolution errors and allows a 15-minute recovery window after startup or a long pause. Keep the generation host online and awake during a run. After three unsuccessful upload attempts the worker reports failure and retains staged files. Local-only generation retains its original completion behavior.

Run node checks/continuity.cjs and the backend test_cloud_publish suite before release. For live acceptance, submit a new story through the site, verify that it completes without intervention, then inspect all scenes, the comic PDF, playback and five activities. CI runs isolated tests and never submits a paid generation.

## Phase 16 · Dragon L, solo scenarios and progress charts

Check the four embedded email logos and responsive brand placement, replay single and group scenarios, and verify filtered outcomes and daily totals in Chrome. Each learner contributes only their latest result per story and question. The seven calendar days end on the latest matching result. No stored responses are rewritten.

## Phase 17 · Automatic Vercel releases

Phase branches, pull requests to main and manual runs only test. A push to main must pass the entire verification job. The serialized release job checks the main SHA before building and again before promotion. It uses the repository Actions secrets VERCEL_TOKEN, VERCEL_ORG_ID and VERCEL_PROJECT_ID. Keep the Vercel Git integration disconnected. Only trusted maintainers should have write access.

The first automation-only update from Phase 16 builds without changing the live alias. Subsequent successful main pushes stage the tested commit and promote it. The release verifies the public API and website and attempts to restore the previous deployment if health checks fail. Inspect the Actions log and Vercel alias if promotion or recovery cannot be confirmed. Rerun a failed main push job after correcting external issues. Docker, n8n, storage and database migrations are outside this release job.

## Phase 18 · Story planner JSON recovery

A provider HTTP 400 with json_validate_failed enters the existing three-attempt planning loop. The retry carries the original brief and corrective guidance without copying the rejected output. Other client errors remain terminal. Check the retry path, model request, final limit and unchanged quiz rules with node checks/phase18_planner.cjs and node checks/phase12_quiz.cjs. The production n8n revision is published separately from the web release.

## Phase 19 · Story reliability and visual continuity

The active workflow template uses the character bible and recurring prop descriptions for illustration, review and correction. The image operation checks incomplete responses and retries within limits. Successful images are retained. The planner repairs weak or repeated scenarios when a lesson is supplied. Quiz construction compares answer text before shuffling choices and their feedback. The worker checks new quiz content at completion. Older saved activities are unchanged.

Run node checks/phase19.cjs, node checks/phase12_quiz.cjs, node checks/continuity.cjs, node n8n/check-cloudflare-recovery.cjs and python checks/sync_lesson_cards.py. After editing the shared activity cards, regenerate the template with python checks/sync_lesson_cards.py --write. These are offline checks. Assess actual illustrations separately. The worker, image operation and n8n template require a separate release.

## Phase 20 · Session recovery and workflow layout

Learners can opt out of the default 30-day session on shared devices. A valid session restores the last supported workspace page and story step on the same browser. Sign-out clears the saved page. Admin verification and expiry rules stay unchanged.

The browser check exercises temporary failures, switching tabs, reopening, account isolation and sign-out. The canvas check runs against the repository template offline. Deployment does not update the local engine.

## Phase 21 · Private story covers

The story list selects artwork and the total count in one database query. A delayed history request no longer blocks the dashboard. Short-lived signed links let the browser fetch private artwork directly. A failed preview falls back to the authenticated media route.

Run `python -m unittest discover -s backend/tests -p test_cover_previews.py -v` with PYTHONPATH set to backend and the test environment from CI. The tests use in-memory SQLite and simulated signing. With the Phase 20 browser setup, run `node checks/phase21_browser.cjs` for the dashboard, My Stories, History, lesson introduction and video poster at 390 and 1440 pixels. These checks simulate delayed history and expired links. They do not measure production network speed.

## Phase 22 · Learner progress

Learner profiles include saved quiz responses and prediction or recall checkpoints. The recent-story overview also shows completed lessons awaiting their first learner activity. History displays the latest result for a repeated prompt within each learner and story. A prediction and memory check are paired only when they refer to the same question and generation and the memory check happened later. Historical nicknames still identify learners within the account.

The browser suite covers responsive layout, checkpoint-only profiles, repeat answers, different quiz versions, empty data and retry. The API test verifies account isolation and excludes answer keys from the progress response.
