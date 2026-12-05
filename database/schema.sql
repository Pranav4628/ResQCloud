-- ==========================================================
-- ResQCloud PostgreSQL Schema
-- ==========================================================
-- This file documents the database structure explicitly in SQL, and is
-- mounted into the Postgres container by docker-compose to initialize
-- the schema in cases where the app doesn't auto-create it first.
-- The backend's SQLAlchemy models (backend/app/models/) are the source
-- of truth and will create/verify these same tables automatically on
-- startup (Base.metadata.create_all) - this file exists for clarity,
-- portability, and so the schema can be inspected without reading Python.
-- ==========================================================

CREATE TABLE IF NOT EXISTS users (
    user_id         VARCHAR PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR NOT NULL,
    role            VARCHAR(20) NOT NULL CHECK (role IN ('CITIZEN', 'RESPONDER', 'ADMIN')),
    phone           VARCHAR(20),
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS incidents (
    incident_id             VARCHAR PRIMARY KEY,
    user_id                 VARCHAR NOT NULL REFERENCES users(user_id),
    category                VARCHAR(20) NOT NULL CHECK (
        category IN ('Medical','Fire','Flood','Earthquake','Accident','Landslide','Cyclone','Other')
    ),
    description             TEXT NOT NULL,
    severity                VARCHAR(10) CHECK (severity IN ('LOW','MEDIUM','HIGH','CRITICAL')),
    priority                VARCHAR(10) CHECK (priority IN ('LOW','MEDIUM','HIGH','CRITICAL')),
    status                  VARCHAR(20) NOT NULL DEFAULT 'REPORTED' CHECK (
        status IN ('REPORTED','VERIFIED','ASSIGNED','IN_PROGRESS','RESOLVED','CLOSED')
    ),
    latitude                DOUBLE PRECISION NOT NULL,
    longitude               DOUBLE PRECISION NOT NULL,
    location_name           VARCHAR(255),
    created_at              TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMP NOT NULL DEFAULT NOW(),
    client_uuid             VARCHAR UNIQUE,
    is_duplicate            BOOLEAN DEFAULT FALSE,
    duplicate_of            VARCHAR REFERENCES incidents(incident_id),
    duplicate_confidence    DOUBLE PRECISION,
    synced                  BOOLEAN DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_incidents_category ON incidents(category);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON incidents(created_at);
CREATE INDEX IF NOT EXISTS idx_incidents_client_uuid ON incidents(client_uuid);

CREATE TABLE IF NOT EXISTS assignments (
    assignment_id   VARCHAR PRIMARY KEY,
    incident_id     VARCHAR NOT NULL REFERENCES incidents(incident_id),
    responder_id    VARCHAR NOT NULL REFERENCES users(user_id),
    assigned_at     TIMESTAMP NOT NULL DEFAULT NOW(),
    status          VARCHAR(20) NOT NULL DEFAULT 'ASSIGNED' CHECK (
        status IN ('ASSIGNED','ACCEPTED','IN_PROGRESS','COMPLETED','CANCELLED')
    )
);

CREATE TABLE IF NOT EXISTS sync_records (
    sync_id         VARCHAR PRIMARY KEY,
    incident_id     VARCHAR NOT NULL,
    sync_status     VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (
        sync_status IN ('PENDING','SYNCING','SYNCED','FAILED','CONFLICT')
    ),
    last_attempt    TIMESTAMP,
    synced_at       TIMESTAMP,
    source          VARCHAR(20) DEFAULT 'edge',
    error_message   VARCHAR
);

CREATE INDEX IF NOT EXISTS idx_sync_records_status ON sync_records(sync_status);

CREATE TABLE IF NOT EXISTS reports (
    report_id       VARCHAR PRIMARY KEY,
    incident_id     VARCHAR REFERENCES incidents(incident_id),
    generated_by    VARCHAR NOT NULL REFERENCES users(user_id),
    generated_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    report_type     VARCHAR(30) DEFAULT 'INCIDENT_SUMMARY',
    content         TEXT
);

-- ==========================================================
-- Entity relationship summary
-- ==========================================================
-- users (1) ----< incidents (reporter)
-- users (1) ----< assignments (responder)
-- incidents (1) ----< assignments
-- incidents (1) ----< sync_records
-- incidents (1) ----< reports
-- incidents (self-reference) duplicate_of -> incidents.incident_id
