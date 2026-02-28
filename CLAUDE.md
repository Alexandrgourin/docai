# DocAI — ChatFirst AI ECM System

## Project Structure
- `backend/` — Python 3.12+, FastAPI, SQLAlchemy 2.0, LangGraph
- `frontend/` — React 18 + TypeScript + Vite + TailwindCSS + shadcn/ui
- `docker-compose.yml` — Dev infrastructure (PostgreSQL, Redis, MinIO, Elasticsearch)

## Backend Commands
```bash
cd backend
uv run uvicorn app.main:app --reload          # Run dev server
uv run pytest -v --cov=app                     # Run tests
uv run ruff check . && uv run ruff format .    # Lint & format
uv run alembic upgrade head                    # Run migrations
uv run alembic revision --autogenerate -m "msg" # Create migration
```

## Frontend Commands
```bash
cd frontend
npm run dev       # Run dev server (Vite)
npm run build     # Build for production
npm run lint      # ESLint
npm run format    # Prettier
```

## Architecture
- **Modular monolith**: each domain in `backend/app/modules/`
- **AI agents**: LangGraph supervisor → sub-agents with MCP tools
- **Multi-tenant**: PostgreSQL RLS, tenant from JWT
- **LLM pluggable**: LiteLLM wrapper, any provider via config

## Code Conventions
- Python: ruff (line-length=120), async/await everywhere, type hints
- Frontend: TypeScript strict, Zustand for client state, TanStack Query for server state
- API: FastAPI routers, Pydantic v2 schemas, dependency injection
- All tenant-scoped queries must include organization_id filter
- Alembic for all DB schema changes
