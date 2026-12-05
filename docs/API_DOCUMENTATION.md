# ResQCloud — API Documentation

Base URL (local): `http://localhost:8000`
Interactive Swagger docs: `http://localhost:8000/docs`
Interactive ReDoc docs: `http://localhost:8000/redoc`

All endpoints except `/`, `/api/health`, `/api/auth/register` and `/api/auth/login*`
require a JWT bearer token:

```
Authorization: Bearer <access_token>
```

Obtain a token from `/api/auth/login-json`. Tokens are valid for 24 hours by default
(`ACCESS_TOKEN_EXPIRE_MINUTES`).

---

## Authentication — `/api/auth`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | none | Create a Citizen or Responder account |
| POST | `/api/auth/login` | none | OAuth2 form-encoded login (used by Swagger UI) |
| POST | `/api/auth/login-json` | none | JSON login used by the React frontend |
| GET  | `/api/auth/me` | any | Get the current authenticated user's profile |

**POST `/api/auth/register`**
```json
{
  "name": "Amit Sharma",
  "email": "amit@example.com",
  "password": "SecurePass1",
  "phone": "9876543210",
  "role": "CITIZEN"
}
```

**POST `/api/auth/login-json`**
```json
{ "email": "citizen1@resqcloud.com", "password": "Citizen@123" }
```
Response:
```json
{
  "access_token": "eyJ...",
  "token_type": "bearer",
  "user": { "user_id": "...", "name": "...", "email": "...", "role": "CITIZEN", ... }
}
```

---

## Incidents — `/api/incidents`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/incidents` | any | Report a new emergency (runs AI priority + duplicate check) |
| GET  | `/api/incidents` | any | List incidents (scoped by role — see below) |
| GET  | `/api/incidents/{id}` | any | Get one incident |
| PATCH| `/api/incidents/{id}/status` | Responder/Admin | Update incident status |
| DELETE | `/api/incidents/{id}` | Admin | Delete an incident |

**Role-based scoping of `GET /api/incidents`:**
- **Citizen** — only their own reported incidents
- **Responder** — only incidents they are assigned to
- **Admin** — all incidents (supports `?status=`, `?category=` filters)

**POST `/api/incidents`**
```json
{
  "category": "Flood",
  "description": "Water rising fast near the market, shops flooding",
  "latitude": 18.4634,
  "longitude": 73.8180,
  "location_name": "Sinhagad Road, Pune",
  "client_uuid": "optional-client-generated-uuid-for-idempotency"
}
```
Response includes AI-derived fields: `priority`, `is_duplicate`, `duplicate_of`,
`duplicate_confidence`.

**PATCH `/api/incidents/{id}/status`**
```json
{ "status": "IN_PROGRESS" }
```
Valid statuses: `REPORTED`, `VERIFIED`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`.

---

## Assignments — `/api/assignments`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/assignments` | Admin | Assign a responder to an incident |
| GET  | `/api/assignments` | Responder/Admin | List assignments (own, for Responders) |
| PATCH| `/api/assignments/{id}/status` | Responder/Admin | Update assignment status |

**POST `/api/assignments`**
```json
{ "incident_id": "...", "responder_id": "..." }
```
Also automatically transitions the incident's status to `ASSIGNED`.

---

## Users — `/api/users` (Admin only)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/users` | List all users (optional `?role=` filter) |
| GET | `/api/users/responders` | List all Responder accounts |
| PATCH | `/api/users/{id}/role` | Change a user's role |
| DELETE | `/api/users/{id}` | Remove a user |

---

## Offline Synchronization — `/api/sync`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/sync/incidents` | any | Batch-sync offline-created incidents |
| GET  | `/api/sync/status` | Admin | List recent sync records |
| GET  | `/api/sync/summary` | Admin | Aggregate counts (synced/pending/failed) |

**POST `/api/sync/incidents`**
```json
{
  "source": "web-offline",
  "items": [
    {
      "client_uuid": "9c1f...-generated-offline",
      "category": "Fire",
      "description": "Small fire near house, contained",
      "latitude": 18.52,
      "longitude": 73.85,
      "location_name": "Test Location",
      "created_at": "2026-09-20T13:30:00"
    }
  ]
}
```
Response:
```json
{
  "results": [
    { "client_uuid": "9c1f...", "status": "SYNCED", "incident_id": "...", "message": "Synced successfully" }
  ],
  "synced_count": 1,
  "failed_count": 0
}
```
`status` is one of `SYNCED`, `DUPLICATE_SKIPPED` (already synced previously — safe to
retry), or `FAILED`.

---

## Dashboard & Reports — `/api/dashboard` (Admin only)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/dashboard/stats` | Aggregate counts by status/category/priority |
| POST | `/api/dashboard/reports/generate` | Snapshot the current stats as a saved Report |
| GET | `/api/dashboard/reports` | List previously generated reports |

---

## AI Modules — `/api/ai`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/ai/predict-priority` | any | Standalone priority prediction (used for live preview while typing) |
| POST | `/api/ai/check-duplicate` | any | Standalone duplicate check against recent same-category incidents |

**POST `/api/ai/predict-priority`**
```json
{ "category": "Fire", "description": "Building on fire, people trapped inside, not breathing" }
```
```json
{
  "priority": "CRITICAL",
  "confidence": 0.97,
  "method": "keyword-rule-boost",
  "model_scores": { "CRITICAL": 0.464, "HIGH": 0.199, "LOW": 0.167, "MEDIUM": 0.170 }
}
```

---

## Edge server API (runs on port 9000, separate service)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/edge/incidents` | Save a report to local SQLite (works fully offline) |
| GET  | `/api/edge/incidents` | List all locally-stored reports |
| GET  | `/api/edge/sync-status` | Current connectivity + pending/synced counts |
| POST | `/api/edge/sync-now` | Force an immediate sync attempt to the cloud |

---

## Health checks

| Method | Path | Service |
|--------|------|---------|
| GET | `/api/health` | Cloud backend |
| GET | `/api/health` (port 9000) | Edge server |
