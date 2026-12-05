# ResQCloud

**An Offline-First Cloud-Edge Platform for Disaster Response and Emergency Coordination**

ResQCloud is a full-stack, software-only academic project that lets citizens report
emergencies (flood, fire, earthquake, cyclone, landslide, accident, medical, etc.),
lets emergency responders act on them, and gives administrators a live coordination
dashboard — **and keeps working even when the internet connection drops**, which is
exactly when disaster-response systems are needed most.

```
NORMAL MODE:
Citizen/Responder → Web App → Cloud API (FastAPI) → PostgreSQL → Admin Dashboard

OFFLINE MODE:
Citizen/Responder → Offline Web App (IndexedDB) / Edge Server (SQLite) → Local Storage

WHEN INTERNET RETURNS:
Local Data → Synchronization Engine → Cloud API → Cloud Database → Admin Dashboard
```

This is a **software-only** project — no Arduino, Raspberry Pi, GPS hardware, or any
physical device is required. "Edge" here means a second, ordinary FastAPI server you
can run on any laptop, simulating a local control room / relief camp node.

---

## 1. Project structure

```
resqcloud/
├── frontend/            React + Vite + Tailwind + IndexedDB + Leaflet
│   └── src/{components,pages,services,hooks,utils}
├── backend/              FastAPI + SQLAlchemy + PostgreSQL + JWT + AI (scikit-learn)
│   └── app/{models,schemas,routers,services,ai,database,utils}
├── edge/                 Local FastAPI + SQLite offline node + sync engine
├── database/schema.sql   Raw PostgreSQL schema (reference / docker-init)
├── docker-compose.yml    Orchestrates postgres + backend + edge + frontend
├── .env.example
└── docs/                 API docs, architecture, offline-sync & AI explainers, viva Q&A
```

---

## 2. Technology stack

| Layer      | Technology |
|------------|------------|
| Frontend   | React, Vite, JavaScript, Tailwind CSS, IndexedDB (`idb`), React Router, Axios, Leaflet/OpenStreetMap |
| Backend    | Python, FastAPI, SQLAlchemy, PostgreSQL, JWT (python-jose + passlib/bcrypt) |
| AI         | Python, scikit-learn (TF-IDF + Logistic Regression, cosine similarity) |
| Edge       | Python, FastAPI, SQLite, `requests`-based sync engine |
| Cloud/Infra| PostgreSQL, Docker, Docker Compose |
| Maps       | OpenStreetMap tiles + Leaflet (no paid Google Maps API) |

---

## 3. Quick start — running everything with Docker (recommended)

This is the simplest path: one command brings up PostgreSQL, the Cloud API, the Edge
server, and the frontend together.

```bash
cd resqcloud
cp .env.example .env
docker compose up --build
```

Then open:
- Frontend: http://localhost:5173
- Cloud API docs (Swagger UI): http://localhost:8000/docs
- Edge server: http://localhost:9000

The backend container automatically runs the seed script on startup (it's idempotent
— it skips seeding if data already exists), so demo accounts and sample incidents are
ready immediately.

To stop: `docker compose down` (add `-v` to also wipe the database volume).

---

## 4. Running everything locally without Docker

If you don't have Docker, or want to run/debug each piece individually (recommended
for a viva demo where you want to show each layer), follow these steps **in order**,
each in its own terminal.

### 4.1 Prerequisites
- Python 3.11+ (3.10+ generally works)
- Node.js 18+
- PostgreSQL 14+ (optional — see note below)

### 4.2 Install everything

```bash
# Backend
cd resqcloud/backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Edge server (separate lightweight requirements file)
cd ../edge
pip install -r requirements.txt

# Frontend
cd ../frontend
npm install
```

### 4.3 Start PostgreSQL

**Option A — you already have PostgreSQL installed:**
```bash
psql -U postgres -c "CREATE USER resqcloud WITH PASSWORD 'resqcloud';"
psql -U postgres -c "CREATE DATABASE resqcloud OWNER resqcloud;"
```

**Option B — run Postgres via Docker only (backend/frontend still run locally):**
```bash
docker run --name resqcloud-postgres -e POSTGRES_USER=resqcloud \
  -e POSTGRES_PASSWORD=resqcloud -e POSTGRES_DB=resqcloud \
  -p 5432:5432 -d postgres:16-alpine
```

**Option C — skip PostgreSQL entirely:** the backend automatically falls back to a
local SQLite file (`backend/resqcloud_local.db`) if it can't connect to
`DATABASE_URL` at startup. This is the fastest way to demo the project and is exactly
what was used to build and test this project. Nothing else changes — same API, same
behaviour, same AI features.

### 4.4 Set environment variables

```bash
cd resqcloud
cp .env.example .env
# edit .env if you changed any ports/passwords
export $(grep -v '^#' .env | xargs)   # Linux/macOS — or use `set -a; source .env; set +a`
```

### 4.5 Seed the database with demo accounts and sample incidents

```bash
cd resqcloud/backend
python -m app.seed
```

This prints the demo login credentials (see section 6) and is safe to re-run — it
skips seeding if users already exist.

### 4.6 Start the backend (Cloud API)

```bash
cd resqcloud/backend
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
Visit http://localhost:8000/docs for interactive Swagger API docs.

### 4.7 Start the Edge server

Run this **from the project root** (`resqcloud/`), not from inside `edge/`, so the
`edge` package resolves correctly:

```bash
cd resqcloud
uvicorn edge.main:app --host 0.0.0.0 --port 9000 --reload
```
Visit http://localhost:9000/docs. The edge server automatically attempts to sync to
the cloud API every 20 seconds in the background (configurable via
`EDGE_SYNC_INTERVAL_SECONDS`).

### 4.8 Start the frontend

```bash
cd resqcloud/frontend
npm run dev
```
Visit http://localhost:5173.

---

## 5. Demo login credentials

Created automatically by `python -m app.seed`:

| Role       | Email                       | Password       |
|------------|------------------------------|----------------|
| Admin      | admin@resqcloud.com          | Admin@123      |
| Responder  | responder1@resqcloud.com     | Responder@123  |
| Responder  | responder2@resqcloud.com     | Responder@123  |
| Citizen    | citizen1@resqcloud.com       | Citizen@123    |
| Citizen    | citizen2@resqcloud.com       | Citizen@123    |

You can also register new Citizen/Responder accounts from the app's Register page.
Administrator accounts can only be created by seeding or directly in the database
(by design — a real system would not let anyone self-register as Admin).

---

## 6. Demonstrating the offline-first behaviour (for viva)

**A. Offline in the browser (IndexedDB queue):**
1. Log in as a Citizen, open DevTools → Network tab → set to "Offline" (or turn off Wi-Fi).
2. Go to "Report Emergency", fill the form, submit. The header will show an
   **Offline Mode** pill with a pending-report count, and the form confirms the
   report was "saved offline."
3. Turn the network back on. Within ~15 seconds (or immediately on the browser's
   `online` event), the app automatically pushes the queued report to the Cloud API.
   The Offline indicator switches to "Synced."

**B. Offline via the Edge server (simulating a relief camp with zero internet):**
1. Stop the backend (`Ctrl+C` on the `uvicorn app.main:app` process) to simulate a
   total internet outage.
2. The Edge server is still running and fully usable: `POST /api/edge/incidents`
   (or build a simple local form against it) still saves reports to
   `edge/edge_local.db` instantly.
3. Check `GET /api/edge/sync-status` — `local_counts` shows `PENDING` reports and
   `cloud_online: false`.
4. Restart the backend. Within `EDGE_SYNC_INTERVAL_SECONDS` (default 20s), the edge
   server's background thread detects the cloud is back and pushes everything via
   `POST /api/sync/incidents`. You can also trigger this instantly with
   `POST /api/edge/sync-now`.
5. As Admin, open **Sync Monitor** in the dashboard to see the sync records with
   `source: edge`.

**Duplicate-sync safety:** every offline report carries a `client_uuid` generated on
the device. If the same batch is sent to `/api/sync/incidents` twice (e.g. a flaky
retry), the backend detects the existing `client_uuid` and returns
`DUPLICATE_SKIPPED` instead of creating a second incident.

---

## 7. More documentation

See the `docs/` folder for:
- `docs/API_DOCUMENTATION.md` — full REST API reference
- `docs/ARCHITECTURE.md` — system architecture, data flow diagrams
- `docs/OFFLINE_SYNC.md` — deep dive on the offline-sync design
- `docs/AI_MODULES.md` — how the priority classifier & duplicate detector work
- `docs/VIVA_QA.md` — common viva questions with model answers
- `docs/DATABASE_SCHEMA.md` — entity relationship explanation

---

## 8. Notes on scope and honesty for the viva

- This is a college-project-grade system: authentication and RBAC are real and
  enforced server-side, but production hardening (rate limiting, refresh tokens,
  email verification, HTTPS termination, audit logging) is intentionally out of
  scope and can be named as "future work" if asked.
- The AI priority classifier is trained on a small, hand-curated dataset (~48
  labeled examples) bundled in `backend/app/ai/training_data.py` — this is by
  design for a reproducible demo, not a production-scale model. It combines a
  real scikit-learn model with an explainable keyword-boost safety rule, which is
  a legitimate and common hybrid pattern in real triage systems.
- The "Edge" node is a second ordinary FastAPI process, not special hardware —
  per the project brief, this is intentionally software-only.
