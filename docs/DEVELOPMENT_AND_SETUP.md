# Development and Setup — DisasterSupply: Emergency Resource Distribution (L05)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Environment Variables (`.env.example`)
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `POSTGRES_DB`
- `DATABASE_URL`
- `REDIS_URL`
- `API_PORT`
- `WEB_PORT`

## 2. Setup Instructions (from `README.md`)
# DisasterSupply — Emergency Resource Distribution

DisasterSupply (`L05`) allocates emergency relief supplies across affected zones, tracks warehouse stock thresholds and shortage alerts, records proof of delivery, and includes a Dart offline field update model.

## Quick Start

1. Start PostgreSQL and Redis:
   ```bash
   cp .env.example .env
   docker compose -f docker-compose.yml -f docker-compose.host.yml up -d
   ```
2. Run FastAPI backend (`http://127.0.0.1:14605`):
   ```bash
   python3 -m venv /tmp/disastersupply-venv
   /tmp/disastersupply-venv/bin/pip install -r backend/requirements.txt
   set -a && source .env && set +a
   /tmp/disastersupply-venv/bin/uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 14605
   ```
3. Build & run frontend (`http://127.0.0.1:13605`):
   ```bash
   cd frontend && npm install && npm run build && npm run preview
   ```

