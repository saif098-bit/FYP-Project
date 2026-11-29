FROM alpine:3.24 AS ffmpeg

RUN apk add --no-cache ffmpeg

FROM n8nio/n8n:2.27.5

USER root

COPY --from=ffmpeg /usr/bin/ffmpeg /usr/local/bin/ffmpeg
COPY --from=ffmpeg /usr/bin/ffprobe /usr/local/bin/ffprobe
COPY --from=ffmpeg /usr/lib /usr/lib
COPY --from=ffmpeg /lib /lib

# Install Sharp separately so n8n's own pnpm dependency tree is untouched.
RUN mkdir -p /opt/n8n-extra \
    && cd /opt/n8n-extra \
    && npm init -y \
    && npm install --omit=dev sharp

ENV NODE_FUNCTION_ALLOW_EXTERNAL=sharp
ENV NODE_PATH=/opt/n8n-extra/node_modules:/home/node/node_modules:/usr/local/lib/node_modules

USER node
COPY n8n/custom /templates/custom
COPY n8n/veloura.storyspark.json /templates/veloura.storyspark.json
COPY deploy/init.cjs /bootstrap/init.cjs
