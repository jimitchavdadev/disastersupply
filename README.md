# DisasterSupply — Emergency Resource Distribution

DisasterSupply coordinates emergency relief stock levels, shortage alerts, row-locked dispatch allocations, and proof-of-delivery (POD) confirmation using **FastAPI**, **PostgreSQL 16**, **Redis 7**, and **React 19**.

## Screenshots

| Relief Dispatch & Stock Levels (`1280x800`) | Mobile Layout (`390x844`) |
|---|---|
| ![DisasterSupply Dashboard](docs/assets/screenshots/dashboard.png) | ![DisasterSupply Mobile](docs/assets/screenshots/mobile-dashboard.png) |

## API & Data Model

- **Tables:** `relief_stocks`, `relief_dispatches`
- **Endpoints (`/api`):**
  - `GET /health` — PostgreSQL & Redis health check
  - `GET /relief/overview` — Metrics, stock lines, and recent dispatches
  - `POST /relief/dispatch` — Allocates stock using `SELECT ... FOR UPDATE` row locking (`400` on insufficient stock)
  - `POST /relief/dispatches/{id}/deliver` — Records POD and blocks double-delivery (`400`/`404`)

## Local Setup & Testing

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.host.yml up -d

cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 14605
# Second terminal:
cd ../frontend && npm install && npm run dev
```

- **Pytest (`1/1` passed):** `cd backend && PYTHONPATH=. .venv/bin/pytest -v`
- **Frontend Build:** `cd frontend && npm run build`
- **Playwright E2E (`1/1` passed):** `cd frontend && npx playwright test --reporter=list`

## Known Limitations

- No authentication/authorization layer (local demo scope).
- `celery` is listed in `backend/requirements.txt` without active worker tasks, and `mobile/lib/offline_dispatch.dart` is a standalone Dart model without a Flutter project.

## License

Copyright 2026 Jimit Chavda. Licensed under the [Apache License, Version 2.0](LICENSE).
