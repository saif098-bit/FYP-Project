FROM python:3.11-slim

WORKDIR /app

RUN pip install --no-cache-dir piper-tts fastapi "uvicorn[standard]"

COPY server.py .

EXPOSE 5000

CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "5000"]
COPY voices.json download.py ./
