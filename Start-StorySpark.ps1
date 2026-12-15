$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
docker compose up -d db n8n runner piper veloura-renderer-main
if ($LASTEXITCODE -ne 0) { throw 'Could not start the Docker Compose services. Check Docker Desktop and the root .env file.' }
Set-Location backend
Write-Host 'Open http://127.0.0.1:8000/ in your browser.'
& '..\.venv\Scripts\python.exe' -m uvicorn website:app --host 0.0.0.0 --port 8000
