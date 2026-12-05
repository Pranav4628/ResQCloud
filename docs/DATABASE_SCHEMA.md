# ResQCloud — Database Schema Explanation

Raw SQL: `database/schema.sql`. SQLAlchemy ORM models (source of truth, auto-creates
tables on backend startup): `backend/app/models/`.

## Entity relationship diagram

```
┌───────────────┐        ┌─────────────────────┐        ┌───────────────┐
│     users       │1      │      incidents         │1      │  assignments    │
│───────────────│───────<│───────────────────────│───────<│───────────────│
│ user_id (PK)    │  reporter │ incident_id (PK)        │        │ assignment_id  │
│ name            │        │ user_id (FK -> users)   │        │ incident_id(FK) │
│ email (unique)  │        │ category                 │        │ responder_id(FK)│
│ password_hash   │        │ description               │        │ assigned_at     │
│ role            │        │ severity                  │        │ status          │
│ phone           │        │ priority   [AI-derived]   │        └───────────────┘
│ created_at      │        │ status                    │
└───────┬────────┘        │ latitude / longitude       │
        │1                │ location_name              │
        │                 │ created_at / updated_at    │
        │ responder       │ client_uuid  [offline sync]│1      ┌───────────────┐
        └────────────────<│ is_duplicate  [AI-derived] │───────<│  sync_records   │
                          │ duplicate_of (self-FK)      │        │───────────────│
                          │ duplicate_confidence         │        │ sync_id (PK)    │
                          │ synced                       │        │ incident_id(FK) │
                          └──────────────┬───────────────┘        │ sync_status     │
                                         │1                       │ last_attempt    │
                                         │                        │ synced_at       │
                                         │                        │ source          │
                                         │                        │ error_message   │
                                         │                        └───────────────┘
                                         │
                                         │1
                                         ▼
                                ┌───────────────┐
                                │    reports      │
                                │───────────────│
                                │ report_id (PK)  │
                                │ incident_id(FK) │  (nullable — dashboard summaries aren't tied to 1 incident)
                                │ generated_by(FK)│
                                │ generated_at    │
                                │ report_type     │
                                │ content (JSON)  │
                                └───────────────┘
```

## Table-by-table

### `users`
Stores all three roles in one table (`role` enum: `CITIZEN`, `RESPONDER`, `ADMIN`)
rather than separate tables per role — simpler joins, and role is just an attribute,
not a fundamentally different entity shape here. `password_hash` uses bcrypt
(`passlib`), never the plaintext password.

### `incidents`
The central table. Notable columns beyond the obvious:
- `priority` — **set by the AI priority classifier**, distinct from `severity`
  (which is reserved for an optional citizen/responder-supplied value — not
  currently populated in the UI but present in the schema for extensibility).
- `client_uuid` — set only for incidents that originated offline (browser IndexedDB
  or Edge server); used for idempotent synchronization (see `docs/OFFLINE_SYNC.md`).
  `NULL` for incidents created directly online.
- `is_duplicate` / `duplicate_of` / `duplicate_confidence` — **set by the AI
  duplicate detector**. `duplicate_of` is a self-referencing foreign key back to
  `incidents.incident_id`.
- `synced` — boolean, effectively always `True` in the current implementation since
  incidents are only ever inserted into the cloud DB once already synced (the
  "unsynced" state lives in the client — IndexedDB / edge SQLite — not in the cloud
  table). Kept in the schema for clarity and possible future use (e.g. showing
  provisional/unverified incidents pushed speculatively).

### `assignments`
A many-to-one join between `incidents` and `users` (constrained to Responder-role
users at the application layer, not via a DB constraint, since SQL doesn't
conditionally constrain by another column's value without a trigger). One incident
can technically have multiple assignment rows over time (e.g. reassigned), though
the current UI creates one at a time.

### `sync_records`
An audit trail of synchronization attempts, independent of the incident's own
`synced` flag. Every incident creation (even a normal online one) writes a
`SYNCED` sync_record with `source='web'`, so the Admin's Sync Monitor has one
unified place to see the full history — not just failures/offline cases. This
makes it easy to answer "how many incidents came from the Edge server today?" or
"has anything ever failed to sync?" from one table.

### `reports`
Generated report snapshots (currently: dashboard summary snapshots, via
`POST /api/dashboard/reports/generate`). `content` stores the report payload as a
JSON string for flexibility (varying report shapes over time) rather than a rigid
set of columns. `incident_id` is nullable because a dashboard-wide report isn't
about one incident.

## Enums used (defined once in the ORM, referenced across tables)

| Enum | Values |
|---|---|
| `UserRole` | `CITIZEN`, `RESPONDER`, `ADMIN` |
| `EmergencyCategory` | `Medical`, `Fire`, `Flood`, `Earthquake`, `Accident`, `Landslide`, `Cyclone`, `Other` |
| `SeverityLevel` (used for both `severity` and AI `priority`) | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` |
| `IncidentStatus` | `REPORTED`, `VERIFIED`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`, `CLOSED` |
| `AssignmentStatus` | `ASSIGNED`, `ACCEPTED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED` |
| `SyncStatus` | `PENDING`, `SYNCING`, `SYNCED`, `FAILED`, `CONFLICT` |

## Primary keys
All primary keys are UUID strings (Python `uuid.uuid4()`, stored as `VARCHAR`)
rather than auto-incrementing integers. This matters specifically for an
offline-first system: a `client_uuid` generated on a disconnected device must never
collide with an ID generated elsewhere, which auto-increment IDs cannot guarantee
across independent SQLite/IndexedDB instances but UUIDs effectively can.

## PostgreSQL vs SQLite in practice
The SQLAlchemy models are database-agnostic (standard column types, no
Postgres-only features), so the exact same model code creates equivalent tables in
either PostgreSQL (cloud/production, via `docker-compose`) or SQLite (automatic
local fallback — see `backend/app/database/session.py`). `database/schema.sql` is
written in standard SQL with Postgres-style `CHECK` constraints for documentation
and for Postgres' docker-entrypoint auto-init; SQLite fallback mode relies on the
SQLAlchemy-generated schema instead, which is functionally equivalent.
