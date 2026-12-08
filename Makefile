SHELL := /usr/bin/env bash
.DEFAULT_GOAL := help

.PHONY: help install dev web api worker test test-web test-api lint format typecheck clean docker-up docker-down db-up db-down db-migrate db-upgrade db-reset pre-commit check

help:
	@echo "DriveOptima Development Commands"
	@echo " install       Install workspace and Python dependencies"
	@echo " dev           Start the complete development environment"
	@echo " web           Start the web application"
	@echo " api           Start the FastAPI backend"
	@echo " worker        Start background workers"
	@echo " test          Run all tests"
	@echo " test-web      Run frontend tests"
	@echo " test-api      Run backend tests"
	@echo " lint          Run all linters"
	@echo " format        Format source code"
	@echo " typecheck     Run static type checks"
	@echo " docker-up     Start infrastructure containers"
	@echo " docker-down   Stop infrastructure containers"
	@echo " db-up         Start database infrastructure"
	@echo " db-migrate    Create database migration"
	@echo " db-upgrade    Apply database migrations"
	@echo " db-reset      Reset development database"
	@echo " pre-commit    Run pre-commit checks"
	@echo " check         Run quality checks"
	@echo " clean         Remove generated artifacts"

install:
	pnpm install
	python -m pip install -e ".[dev]"

dev:
	@echo "Start infrastructure with: make docker-up"
	@echo "Run web and API in separate terminals using: make web and make api"

web:
	pnpm --filter @driveoptima/web dev

api:
	uvicorn apps.api.main:app --host 0.0.0.0 --port 8000 --reload

worker:
	celery -A apps.api.workers.celery_app worker --loglevel=INFO

test: test-web test-api

test-web:
	pnpm --filter @driveoptima/web test

test-api:
	pytest -q

lint:
	pnpm lint
	ruff check .

format:
	pnpm format
	ruff format .

typecheck:
	pnpm typecheck
	mypy apps packages

docker-up:
	docker compose up -d

docker-down:
	docker compose down

db-up:
	docker compose up -d postgres redis

db-down:
	docker compose stop postgres redis

db-migrate:
	alembic revision --autogenerate -m "$(message)"

db-upgrade:
	alembic upgrade head

db-reset:
	alembic downgrade base
	alembic upgrade head

pre-commit:
	pre-commit run --all-files

check: lint typecheck test

clean:
	rm -rf apps/web/dist apps/web/coverage .pytest_cache .mypy_cache .ruff_cache
	rm -rf apps/api/__pycache__ packages/*/__pycache__
