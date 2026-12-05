# ResQCloud — Architecture

## 1. High-level component diagram

```
                         ┌────────────────────────┐
                         │        Citizen /         │
                         │   Emergency Responder     │
                         └─────────────┬─────────────┘
                                       │
                     ┌─────────────────┴─────────────────┐
                     │                                     │
        (online, browser reachable)              (offline / no internet)
                     │                                     │
                     ▼                                     ▼
        ┌─────────────────────────┐          ┌───────────────────────────┐
        │   React Web App          │          │   React Web App            │
        │   (Vite + Tailwind)      │          │   writes to IndexedDB       │
        │   direct Axios calls     │          │   (pending_incidents queue) │
        └──────────────┬───────────┘          └───────────────┬────────────┘
                        │                                       │
                        │                         OR: local network only ▼
                        │                              ┌─────────────────────┐
                        │                              │   Edge Server         │
                        │                              │   FastAPI + SQLite     │
                        │                              │  (edge/edge_local.db)  │
                        │                              └───────────┬─────────┘
                        │                                          │
                        ▼                                          ▼
              ┌───────────────────────────────────────────────────────────┐
              │                      Cloud API (FastAPI)                    │
              │   /api/auth  /api/incidents  /api/assignments  /api/users    │
              │   /api/sync  /api/dashboard  /api/ai                         │
              │                                                               │
              │   ┌───────────────┐   ┌─────────────────────────────────┐    │
              │   │ AI Modules     │   │ Auth & RBAC (JWT)                 │    │
              │   │ - priority      │   │ - Citizen / Responder / Admin     │    │
              │   │   classifier    │   └─────────────────────────────────┘    │
              │   │ - duplicate     │                                          │
              │   │   detector      │                                          │
              │   └───────────────┘                                          │
              └──────────────────────────────┬────────────────────────────────┘
                                             │
                                             ▼
                                  ┌───────────────────────┐
                                  │   PostgreSQL (Cloud DB)  │
                                  │   users / incidents /     │
                                  │   assignments / sync_     │
                                  │   records / reports        │
                                  └─────────────┬─────────────┘
                                                │
                                                ▼
                                  ┌───────────────────────┐
                                  │   Admin Dashboard         │
                                  │   (same React app,         │
                                  │    ADMIN role)              │
                                  └───────────────────────┘
```

## 2. Why this architecture

Disaster response cannot depend on internet connectivity being available, because
disasters are exactly the events most likely to disrupt it (downed cell towers,
overloaded networks, flooded exchanges). ResQCloud addresses this with two
complementary offline layers:

1. **Browser-level offline queue (IndexedDB)** — handles the common case: an
   individual citizen's phone/laptop temporarily loses signal. The React app keeps
   working, writes reports to IndexedDB, and syncs automatically the moment
   `navigator.onLine` flips back to true (or on a periodic background check).

2. **Edge server (local FastAPI + SQLite)** — handles the more severe case: an
   entire location (a relief camp, a taluka control room) has no internet at all,
   but people on the same local Wi-Fi/LAN still need to file and see reports. The
   Edge server runs entirely independently of the cloud and only reaches out to it
   in the background, opportunistically, when connectivity returns.

Both layers converge on the same Cloud API endpoint — `POST /api/sync/incidents` —
which is idempotent via client-generated UUIDs, so retries and multiple sync sources
never create duplicate incidents.

## 3. Request flow — normal (online) incident report

1. Citizen fills the "Report Emergency" form in the React app.
2. `reportIncident()` (frontend/src/services/incidentService.js) checks
   `navigator.onLine` — true, so it calls `POST /api/incidents` directly via Axios.
3. FastAPI's `incidents` router validates the payload (Pydantic schema), resolves the
   authenticated user from the JWT.
4. `create_incident_with_ai()` (backend/app/services/incident_service.py):
   a. Fetches recent (48h) same-category incidents as duplicate-detection candidates.
   b. Runs `detect_duplicate()` — TF-IDF cosine similarity + Haversine distance.
   c. Runs `priority_classifier.predict()` — TF-IDF + Logistic Regression, with a
      keyword-boost safety net for clearly critical language.
   d. Persists the Incident row (with AI-derived `priority`, `is_duplicate`,
      `duplicate_confidence`) and a `SyncRecord` row (status `SYNCED`, source `web`).
5. Response returns to the frontend with the full incident, including AI fields.
6. Admin's dashboard (polling every ~10s) reflects the new incident immediately.

## 4. Request flow — offline incident report + later sync

1. Citizen fills the same form while offline. `reportIncident()` detects
   `navigator.onLine === false` and instead calls `queueIncident()`
   (frontend/src/services/offlineDb.js), which writes a record — including a
   browser-generated `client_uuid` — into the IndexedDB `pending_incidents` store.
2. The Navbar's `OfflineIndicator` shows "Offline Mode · N queued."
3. When the browser regains connectivity, the `online` window event (and a 15s
   safety-poll) triggers `runSync()` (frontend/src/services/syncEngine.js), which:
   a. Reads all pending records from IndexedDB.
   b. POSTs them as a batch to `/api/sync/incidents`.
   c. On success, deletes each synced record from IndexedDB and shows a toast
      ("Synced N report(s)").
4. Server-side, `/api/sync/incidents` runs the exact same
   `create_incident_with_ai()` path as the online flow — so offline-created
   incidents get the same AI priority classification and duplicate detection,
   just delayed until they reach the cloud.

## 5. Request flow — Edge server (zero-internet site)

1. A citizen at a relief camp with no internet submits a report through a local
   form/tool talking to the Edge server (`POST /api/edge/incidents`, port 9000).
2. `edge/database.py` writes it straight to local SQLite (`edge_local.db`) with
   `sync_status = 'PENDING'`. This never touches the network.
3. A background thread inside the Edge server (`edge/sync_service.py`,
   `start_background_sync_loop()`) wakes up every `EDGE_SYNC_INTERVAL_SECONDS`
   (default 20s) and calls `sync_now()`:
   a. Pings the cloud API's `/api/health`.
   b. If reachable, logs in as a configured service account
      (`EDGE_SERVICE_EMAIL` / `EDGE_SERVICE_PASSWORD`) to get a JWT.
   c. POSTs all `PENDING` local rows to `/api/sync/incidents` with
      `source: "edge"`.
   d. Marks each row `SYNCED` (or `FAILED`) locally based on the per-item result.
4. Admins can watch this happen live in the **Sync Monitor** page, which reads
   `/api/sync/status` and `/api/sync/summary`.

## 6. Role-based access control (RBAC)

Enforced server-side via FastAPI dependencies (`backend/app/utils/deps.py`):
- `get_current_user` — decodes the JWT, loads the User row.
- `require_roles(*roles)` — a dependency factory used on route handlers to restrict
  access (e.g. `Depends(require_roles(UserRole.ADMIN))`).

Enforcement is never purely client-side: the React app also uses `ProtectedRoute` to
hide UI a role shouldn't see, but every API endpoint independently re-checks the
role from the verified JWT, so a Citizen cannot call Admin endpoints even by hitting
the API directly.

## 7. Deployment topology (Docker Compose)

```
docker-compose.yml
├── postgres   (postgres:16-alpine, persisted volume, schema.sql auto-loaded)
├── backend    (FastAPI Cloud API, seeds DB on boot, port 8000)
├── edge       (FastAPI Edge node, syncs to `backend` via internal Docker network, port 9000)
└── frontend   (Vite build served by nginx, port 5173 → container port 80)
```

In Docker, the Edge container's `CLOUD_API_URL` points to `http://backend:8000`
(Docker's internal DNS), not `localhost`, since it's a separate container.
