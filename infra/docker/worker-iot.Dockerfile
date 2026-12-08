# syntax=docker/dockerfile:1.7

ARG PYTHON_VERSION=3.12

# ---------------------------------------------------------
# Build stage
# ---------------------------------------------------------
FROM python:${PYTHON_VERSION}-slim-bookworm AS builder

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /build

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        build-essential \
        gcc \
        g++ \
        libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY services/worker_iot/requirements.txt ./requirements.txt

RUN python -m venv /opt/venv \
    && /opt/venv/bin/pip install --upgrade pip setuptools wheel \
    && /opt/venv/bin/pip install -r requirements.txt

# ---------------------------------------------------------
# Production runtime
# ---------------------------------------------------------
FROM python:${PYTHON_VERSION}-slim-bookworm AS runtime

LABEL org.opencontainers.image.title="DriveOptima IoT Worker" \
      org.opencontainers.image.description="Asynchronous IoT telemetry ingestion and event processing worker" \
      org.opencontainers.image.vendor="DriveOptima Global"

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONFAULTHANDLER=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PATH="/opt/venv/bin:$PATH" \
    PYTHONPATH="/app" \
    SERVICE_NAME="worker-iot" \
    ENVIRONMENT="production" \
    WORKER_CONCURRENCY=4 \
    WORKER_SHUTDOWN_TIMEOUT=30 \
    TMPDIR="/tmp/driveoptima"

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        libpq5 \
        libgomp1 \
        ca-certificates \
        tini \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 10001 driveoptima \
    && useradd --system \
        --uid 10001 \
        --gid driveoptima \
        --home-dir /home/driveoptima \
        --create-home \
        --shell /usr/sbin/nologin \
        driveoptima \
    && mkdir -p /app /app/tmp /tmp/driveoptima \
    && chown -R driveoptima:driveoptima \
        /app \
        /home/driveoptima \
        /tmp/driveoptima

WORKDIR /app

COPY --from=builder /opt/venv /opt/venv
COPY --chown=driveoptima:driveoptima services/worker_iot/ /app/

USER 10001:10001

STOPSIGNAL SIGTERM

ENTRYPOINT ["/usr/bin/tini", "--"]

CMD ["python", "-m", "app.worker"]
