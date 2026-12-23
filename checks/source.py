"""Check tracked paths and common secret formats without echoing match contents."""
import json
from pathlib import Path
import re
import subprocess

paths = subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0")[:-1]
forbidden = re.compile(r"(^|/)(\.env(?!\.example$)|\.venv/|node_modules/|backend/media/|credentials\.json|\.n8n/)|\.(pem|sqlite3?|key|dump|bak|log)$", re.I)
secrets = re.compile(rb"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:github_pat_|gh[pousr]_|gsk_|sk-proj-)[a-zA-Z0-9_-]{28,}|postgres(?:ql)?://[^:\s/]+:[^$\s@/]+@(?!(?:localhost|127\.0\.0\.1|db):)")
for name in paths:
    p = Path(name)
    if p.is_symlink() or forbidden.search(name) or secrets.search(p.read_bytes()):
        raise SystemExit(f"Review sensitive path or content in {name}")
    if name.endswith(".json"):
        json.loads(p.read_text(encoding="utf-8-sig"))
for name in ("frontend/package-lock.json", "backend/requirements.txt", "docker-compose.yml",
             "n8n/veloura.storyspark.json", "deploy/Web.Dockerfile", "video-service/server.py"):
    if name not in paths:
        raise SystemExit(f"Missing file: {name}")
print(f"Checked {len(paths)} files. This is a basic guard, not a full secret audit.")

