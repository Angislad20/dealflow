set dotenv-load := true
set shell := ["bash", "-euo", "pipefail", "-c"]

# List available recipes
default:
    @just --list

# --- Setup ---

# Install all backend and frontend dependencies
setup: backend-install frontend-install

# Install Python dependencies with uv
backend-install:
    cd backend && uv sync

# Install Node dependencies with pnpm
frontend-install:
    cd frontend && pnpm install

# --- Database ---

# Start local PostgreSQL container
db-up:
    docker compose up -d postgres

# Stop local services
db-down:
    docker compose down

# Follow PostgreSQL container logs
db-logs:
    docker compose logs -f postgres

# Reset PostgreSQL volume and restart
db-reset:
    docker compose down -v
    docker compose up -d postgres

# Apply Alembic database migrations
db-migrate:
    cd backend && uv run alembic upgrade head

# Seed realistic synthetic West Africa demo dataset
db-seed:
    cd backend && uv run python -m app.db.seed

# --- Development ---

# Run FastAPI backend with hot reload
dev-backend:
    cd backend && uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Run SolidJS frontend dev server
dev-frontend:
    cd frontend && pnpm dev

# --- Quality & Tests ---

# Run all linters
lint: lint-backend lint-frontend

# Lint Python code with Ruff
lint-backend:
    cd backend && uv run ruff check .

# Lint frontend code
lint-frontend:
    cd frontend && pnpm lint

# Format all code
fmt: fmt-backend fmt-frontend

# Format Python code with Ruff
fmt-backend:
    cd backend && uv run ruff format .

# Format frontend code
fmt-frontend:
    cd frontend && pnpm format

# Run all type checks
typecheck: typecheck-backend typecheck-frontend

# Type-check backend with mypy
typecheck-backend:
    cd backend && uv run mypy app

# Type-check frontend with TypeScript
typecheck-frontend:
    cd frontend && pnpm typecheck

# Run all test suites
test: test-backend test-frontend

# Run backend tests with pytest
test-backend:
    cd backend && uv run pytest

# Run frontend tests with Vitest
test-frontend:
    cd frontend && pnpm test

# Run full verification suite (lint, typecheck, tests)
check: lint typecheck test
