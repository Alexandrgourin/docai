.PHONY: dev dev-backend dev-frontend test lint format migrate seed clean

# Development
dev:
	docker compose up -d postgres redis minio elasticsearch
	@echo "Infrastructure started. Run 'make dev-backend' and 'make dev-frontend' in separate terminals."

dev-backend:
	cd backend && uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

dev-frontend:
	cd frontend && npm run dev

# Database
migrate:
	cd backend && uv run alembic upgrade head

migrate-new:
	cd backend && uv run alembic revision --autogenerate -m "$(msg)"

seed:
	cd backend && uv run python -m app.seed

# Testing
test:
	cd backend && uv run pytest -v --cov=app --cov-report=term-missing

test-unit:
	cd backend && uv run pytest tests/unit -v

test-integration:
	cd backend && uv run pytest tests/integration -v

# Code quality
lint:
	cd backend && uv run ruff check .
	cd backend && uv run ruff format --check .
	cd frontend && npm run lint

format:
	cd backend && uv run ruff check --fix .
	cd backend && uv run ruff format .
	cd frontend && npm run format

# Docker
up:
	docker compose up -d

down:
	docker compose down

build:
	docker compose build

# Clean
clean:
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name .pytest_cache -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name .mypy_cache -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name .ruff_cache -exec rm -rf {} + 2>/dev/null || true
