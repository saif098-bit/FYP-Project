FROM node:22-alpine AS frontend
WORKDIR /site
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.13-slim
WORKDIR /app/backend
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/app ./app
COPY backend/website.py .
COPY --from=frontend /site/dist /app/frontend/dist
CMD ["uvicorn","website:app","--host","0.0.0.0","--port","8000"]
