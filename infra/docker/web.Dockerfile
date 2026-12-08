# syntax=docker/dockerfile:1.7

ARG NODE_VERSION=22
ARG NGINX_VERSION=1.27

# ---------------------------------------------------------
# Frontend build stage
# ---------------------------------------------------------
FROM node:${NODE_VERSION}-bookworm-slim AS builder

ENV CI=true \
    NODE_ENV=production

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN pnpm install --frozen-lockfile

COPY apps/web/ ./apps/web/

WORKDIR /app/apps/web

ARG VITE_API_BASE_URL=/api/v1
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN pnpm build

# ---------------------------------------------------------
# Production web runtime
# ---------------------------------------------------------
FROM nginx:${NGINX_VERSION}-alpine AS runtime

LABEL org.opencontainers.image.title="DriveOptima Global Web" \
      org.opencontainers.image.description="Production frontend for DriveOptima Global" \
      org.opencontainers.image.vendor="DriveOptima Global"

ENV PORT=8080

RUN addgroup -S driveoptima \
    && adduser -S -D -H -G driveoptima driveoptima \
    && mkdir -p /usr/share/nginx/html \
        /var/cache/nginx \
        /var/run \
        /tmp/nginx \
    && chown -R driveoptima:driveoptima \
        /usr/share/nginx/html \
        /var/cache/nginx \
        /var/run \
        /tmp/nginx \
    && sed -i 's/listen  *80;/listen 8080;/' /etc/nginx/conf.d/default.conf

COPY --from=builder --chown=driveoptima:driveoptima \
    /app/apps/web/dist/ /usr/share/nginx/html/

COPY infra/docker/nginx-web.conf /etc/nginx/conf.d/default.conf

USER driveoptima

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/health || exit 1

STOPSIGNAL SIGQUIT

CMD ["nginx", "-g", "daemon off;"]
