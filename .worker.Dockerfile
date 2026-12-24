ARG WORKER_BASE_IMAGE=lernova-live:hybrid
FROM ${WORKER_BASE_IMAGE}
COPY backend/app ./app
CMD ["uvicorn","app.cloud_worker:app","--host","127.0.0.1","--port","8000","--no-access-log"]
