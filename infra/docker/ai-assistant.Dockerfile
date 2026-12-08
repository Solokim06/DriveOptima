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
        libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY services/ai_assistant/requirements.txt ./requirements.txt

RUN python -m venv /opt/venv \
    && /opt/venv/bin/pip install --upgrade pip setuptools wheel \
    && /opt/venv/bin/pip install -r requirements.txt

# ---------------------------------------------------------
# Production runtime
# ---------------------------------------------------------
FROM python:${PYTHON_VERSION}-slim-bookworm AS runtime

LABEL org.opencontainers.image.title="DriveOptima AI Assistant" \
      org.opencontainers.image.description="AI orchestration and assistant service for DriveOptima Global" \
      org.opencontainers.image.vendor="DriveOptima Global"

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONFAULTHANDLER=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PATH="/opt/venv/bin:$PATH" \
    PYTHONPATH="/app" \
    PORT=8101 \
    SERVICE_NAME="ai-assistant" \
    ENVIRONMENT="production"

RUN groupadd --system --gid 10001 driveoptima \
    && useradd --system \
        --uid 10001 \
        --gid driveoptima \
        --home-dir /home/driveoptima \
        --create-home \
        --shell /usr/sbin/nologin \
        driveoptima \
    && mkdir -p /app /app/tmp \
    && chown -R driveoptima:driveoptima /app /home/driveoptima

WORKDIR /app

COPY --from=builder /opt/venv /opt/venv
COPY --chown=driveoptima:driveoptima services/ai_assistant/ /app/

USER 10001:10001

EXPOSE 8101

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:' + os.getenv('PORT', '8101') + '/health/live', timeout=3)" || exit 1

STOPSIGNAL SIGTERM

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8101", "--proxy-headers"]
