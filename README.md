# Learn Through Innovation AI — Frontend Phase 1 (Authentication)

React + Vite + TypeScript frontend → FastAPI backend → PostgreSQL (Docker). Email OTP via Gmail SMTP.

## Run locally (Windows, PowerShell)

### 1. Database
```powershell
copy .env.example .env          # set POSTGRES_PASSWORD (letters+digits only, no @ : / #)
docker compose up -d
```

### 2. Backend
```powershell
cd backend
python -m venv .venv            # Python 3.11–3.13
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"   # paste result as SECRET_KEY
```
Edit `backend/.env`: same DB password as the root `.env`, your Gmail address, and the 16-character Google App Password (no spaces) as `SMTP_PASSWORD`.
```powershell
uvicorn app.main:app --reload --port 8000
```
Check http://127.0.0.1:8000/api/health and the API docs at http://127.0.0.1:8000/docs.

### 3. Frontend
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```
Open http://localhost:5173

## Verify data landed in PostgreSQL
```powershell
docker exec -it storyspark-db psql -U storyspark -d storyspark -c "select email, is_verified, left(password_hash,7) as hash_prefix from users;"
```
`hash_prefix` should start with `$2b$` (bcrypt). OTP table stores only HMAC hashes.
