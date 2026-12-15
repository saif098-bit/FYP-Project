$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
docker start storyspark-db n8n n8n-sharp-runner piper veloura-renderer-main
if ($LASTEXITCODE -ne 0) { throw 'Open Docker Desktop and try again.' }
Set-Location backend
Write-Host 'Open http://127.0.0.1:8000/ in your browser.'
& '..\.venv\Scripts\python.exe' -m uvicorn website:app --host 0.0.0.0 --port 8000
