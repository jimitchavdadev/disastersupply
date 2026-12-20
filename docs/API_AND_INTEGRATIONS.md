# API and Integrations — DisasterSupply: Emergency Resource Distribution (L05)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. API Architecture
JSON-over-HTTP REST API serving the frontend application and automated test clients.

## 2. Detected Endpoints
- `GET /api/health`
- `GET /api/relief/overview`
- `POST /api/relief/dispatch`
- `POST /api/relief/dispatches/{dispatch_id}/deliver`

## 3. Validation & Error Responses
- Malformed JSON or missing required parameters return `400 Bad Request` or `422 Unprocessable Entity`.
- Missing resources return `404 Not Found`.
