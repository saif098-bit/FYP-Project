# StorySpark project cleanup report

## Scope and outcome

Audited the main Desktop installation. The frontend is built with TypeScript and Vite and its compiled assets are served by the FastAPI website. The backend dispatches generation jobs to n8n, accepts callbacks and stores story records and media. The separate rendering service loads the shot-direction model. These boundaries informed which files were safe to remove.

## Removals

- Removed three unused standard-library imports from video-service/server.py (deque, ThreadPoolExecutor and Path). A Python syntax-tree scan found no usage in that module. A fresh import in the renderer container registered the health and render endpoints successfully.
- Removed 38 generated Python bytecode files under backend. Each matched a CPython cache naming pattern and had a corresponding Python source file in its parent package. Python can regenerate these during normal use. The per-file inventory follows below.

## Retained files and reasoning

- Kept backend/fake.png, backend/page1.jpg, backend/test.mp4 and backend/persistence-test-results.txt. No application reference established their purpose, and they may be manual acceptance fixtures or test evidence.
- Kept the two pre-phase-3b backup files and the phase manifests. Their usefulness for manual rollback and project history cannot be determined from imports.
- Kept main-server logs because the launch environment can still write to them. Kept backend/media because database rows and authenticated download routes can refer to it.
- Kept frontend/dist because the website serves it directly. Kept frontend/.test-build because the Node test file imports its compiled modules. Kept node_modules and .venv as the installed development and runtime environments.
- Kept backend/app/main.py's generation_models import because it registers SQLAlchemy tables. Kept n8n helpers, workflow exports, model weights, Docker configuration, environment files and authentication settings.
- A byte-for-byte comparison found no identical nonempty files among first-party Python, TypeScript, TSX, CSS, CJS, PNG and WebP files outside installed packages, generated output, caches and stored media. Similar-looking components with distinct behavior were retained.

## Dependencies and organization

Removed zero package dependencies. TypeScript found no unused locals or parameters. Kept the package manifests, lockfile and directory layout. Moving service directories would affect launcher paths, static serving and Docker bind mounts.

## Verification after cleanup

| Check | Result |
| --- | --- |
| Backend unittest discovery | 42 passed. The dispatch tests exercised simulated HTTP and timeout failures. |
| Frontend npm test | 10 passed. |
| Frontend production build | Type checking and Vite build passed. Output went to a temporary directory to preserve the running site's assets. |
| Four standalone n8n checks | Quiz construction, visual continuity, evidence gating and provider recovery passed. |
| n8n runtime recovery fixture | Passed in a disposable offline container. Verified replay of the character and comic recovery branches. |
| Renderer import inside its container | Passed. Both /health and /render registered. |

These checks cover the affected code and local integrations. A fresh live provider generation, email delivery and an end-to-end video render were outside this cleanup verification.

## Remaining recommendations

Confirm who maintains the sample media and historical rollback files before archiving them. Review log rotation separately if the server logs grow. No additional removal was justified by this audit.

## Bytecode removal inventory

- backend/__pycache__/website.cpython-313.pyc
- backend/app/__pycache__/__init__.cpython-313.pyc
- backend/app/__pycache__/config.cpython-313.pyc
- backend/app/__pycache__/database.cpython-313.pyc
- backend/app/__pycache__/emailer.cpython-313.pyc
- backend/app/__pycache__/generation_dispatch.cpython-313.pyc
- backend/app/__pycache__/generation_media.cpython-313.pyc
- backend/app/__pycache__/generation_models.cpython-313.pyc
- backend/app/__pycache__/generation_policy.cpython-313.pyc
- backend/app/__pycache__/generation_schemas.cpython-313.pyc
- backend/app/__pycache__/generation_security.cpython-313.pyc
- backend/app/__pycache__/generation_service.cpython-313.pyc
- backend/app/__pycache__/generation_settings.cpython-313.pyc
- backend/app/__pycache__/log_safety.cpython-313.pyc
- backend/app/__pycache__/main.cpython-313.pyc
- backend/app/__pycache__/models.cpython-313.pyc
- backend/app/__pycache__/otp.cpython-313.pyc
- backend/app/__pycache__/pdf_builder.cpython-313.pyc
- backend/app/__pycache__/rate_limit.cpython-313.pyc
- backend/app/__pycache__/schemas.cpython-313.pyc
- backend/app/__pycache__/security.cpython-313.pyc
- backend/app/__pycache__/story_content.cpython-313.pyc
- backend/app/__pycache__/story_options.cpython-313.pyc
- backend/app/__pycache__/story_schemas.cpython-313.pyc
- backend/app/__pycache__/tools_job_token.cpython-313.pyc
- backend/app/__pycache__/tools_verify_persistence.cpython-313.pyc
- backend/app/routers/__pycache__/__init__.cpython-313.pyc
- backend/app/routers/__pycache__/auth.cpython-313.pyc
- backend/app/routers/__pycache__/generation.cpython-313.pyc
- backend/app/routers/__pycache__/ideas.cpython-313.pyc
- backend/app/routers/__pycache__/learning.cpython-313.pyc
- backend/app/routers/__pycache__/library.cpython-313.pyc
- backend/app/routers/__pycache__/n8n_callbacks.cpython-313.pyc
- backend/app/routers/__pycache__/stories.cpython-313.pyc
- backend/tests/__pycache__/__init__.cpython-313.pyc
- backend/tests/__pycache__/test_dispatch_policy.cpython-313.pyc
- backend/tests/__pycache__/test_n8n_workflow.cpython-313.pyc
- backend/tests/__pycache__/test_pure_helpers.cpython-313.pyc
