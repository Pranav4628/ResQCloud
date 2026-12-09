"""
Edge server local database (SQLite).

The Edge server represents a local machine (e.g. a laptop at a relief
camp, a taluka/district control room, or a community center) that keeps
working even when the internet connection to the cloud is completely
down. Citizens/responders on the same local Wi-Fi/LAN can still submit
and view incidents through this local FastAPI + SQLite instance.

When internet connectivity returns, sync_service.py pushes everything
that was recorded here up to the cloud API's /api/sync/incidents
endpoint.
"""
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
import pytz

# India Standard Time is UTC+5:30
IST = pytz.timezone('Asia/Kolkata')

def get_ist_now():
    """Return current time in IST."""
    return datetime.now(IST)

DB_PATH = Path(__file__).parent / "edge_local.db"


def get_connection():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS local_incidents (
            client_uuid TEXT PRIMARY KEY,
            category TEXT NOT NULL,
            description TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            location_name TEXT,
            severity TEXT,
            reporter_name TEXT,
            reporter_phone TEXT,
            reporter_email TEXT,
            created_at TEXT NOT NULL,
            sync_status TEXT NOT NULL DEFAULT 'PENDING',
            synced_at TEXT,
            last_attempt TEXT,
            cloud_incident_id TEXT
        )
    """)
    conn.commit()
    conn.close()


def insert_incident(data: dict) -> str:
    client_uuid = data.get("client_uuid") or str(uuid.uuid4())
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT OR IGNORE INTO local_incidents
        (client_uuid, category, description, latitude, longitude, location_name,
         severity, reporter_name, reporter_phone, reporter_email, created_at, sync_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')
    """, (
        client_uuid, data["category"], data["description"], data["latitude"],
        data["longitude"], data.get("location_name"), data.get("severity"),
        data.get("reporter_name"), data.get("reporter_phone"), data.get("reporter_email"),
        data.get("created_at") or get_ist_now().isoformat(),
    ))
    conn.commit()
    conn.close()
    return client_uuid


def get_all_incidents():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM local_incidents ORDER BY created_at DESC")
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return rows


def get_pending_incidents():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM local_incidents WHERE sync_status = 'PENDING' ORDER BY created_at ASC")
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return rows


def mark_synced(client_uuid: str, cloud_incident_id: str):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
        UPDATE local_incidents
        SET sync_status = 'SYNCED', synced_at = ?, last_attempt = ?, cloud_incident_id = ?
        WHERE client_uuid = ?
    """, (get_ist_now().isoformat(), get_ist_now().isoformat(), cloud_incident_id, client_uuid))
    conn.commit()
    conn.close()


def mark_failed(client_uuid: str):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
        UPDATE local_incidents SET sync_status = 'FAILED', last_attempt = ? WHERE client_uuid = ?
    """, (get_ist_now().isoformat(), client_uuid))
    conn.commit()
    conn.close()


def get_sync_counts():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT sync_status, COUNT(*) as c FROM local_incidents GROUP BY sync_status")
    counts = {row["sync_status"]: row["c"] for row in cur.fetchall()}
    conn.close()
    return counts
