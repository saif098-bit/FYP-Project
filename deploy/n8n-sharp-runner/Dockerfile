FROM debian:bookworm-slim AS fonts
RUN apt-get update && apt-get install -y fonts-comic-neue && find /usr/share/fonts -iname '*bold.otf' -exec cp {} /tmp/ComicNeue-Bold.ttf \; && test -s /tmp/ComicNeue-Bold.ttf
FROM n8nio/runners:2.27.5

USER root

# Install sharp separately so the n8n runner's own pnpm dependency
# structure remains untouched.
RUN mkdir -p /opt/n8n-extra/node_modules \
    && cd /opt/n8n-extra \
    && pnpm init \
    && pnpm add sharp

# Make the extra dependency location available to the JavaScript runner.
ENV NODE_PATH=/opt/n8n-extra/node_modules

# Install Comic Neue font for Sharp text rendering.
RUN mkdir -p /usr/share/fonts/truetype/comicneue

COPY --from=fonts /tmp/ComicNeue-Bold.ttf /usr/share/fonts/truetype/comicneue/ComicNeue-Bold.ttf

# Keep the existing n8n task-runner configuration.
COPY n8n-task-runners.json /etc/n8n-task-runners.json

USER runner
