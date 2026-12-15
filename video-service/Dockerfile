FROM python:3.11-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg fontconfig fonts-comic-neue fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY server.py shot_direction.py shot-model.json facial_animation.py face_rig.py face-rigs.json ./
COPY install_rhubarb.py ./
ARG WITH_LIP_SYNC=1
RUN if [ "$WITH_LIP_SYNC" = "1" ]; then python install_rhubarb.py --destination /opt/storyspark/rhubarb; fi

RUN mkdir -p /music
ENV MUSIC_DIR=/music

EXPOSE 5001
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "5001"]
