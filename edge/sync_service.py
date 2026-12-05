"""
Edge synchronization service.

Periodically (and on-demand) checks whether the cloud API is reachable.
If it is, pushes all PENDING local incidents to the cloud's
/api/sync/incidents batch endpoint and marks them SYNCED locally.

This is the "Local Data -> Synchronization Engine -> Cloud API" arrow in
the architecture diagram, implemented as plain HTTP calls using
`requests`, with basic retry-safe idempotent behavior (client_uuid).
"""
import os
import threading
import time

import requests

from edge import database

CLOUD_API_URL = os.getenv("CLOUD_API_URL", "http://localhost:8000")
EDGE_SERVICE_EMAIL = os.getenv("EDGE_SERVICE_EMAIL", "admin@resqcloud.com")
EDGE_SERVICE_PASSWORD = os.getenv("EDGE_SERVICE_PASSWORD", "Admin@123")
SYNC_INTERVAL_SECONDS = int(os.getenv("EDGE_SYNC_INTERVAL_SECONDS", "20"))

_last_status = {"online": False, "last_check": None, "last_sync": None, "last_error": None}


def is_cloud_reachable() -> bool:
    try:
        resp = requests.get(f"{CLOUD_API_URL}/api/health", timeout=3)
        return resp.status_code == 200
    except requests.RequestException:
        return False


def _get_cloud_token() -> str:
    resp = requests.post(
        f"{CLOUD_API_URL}/api/auth/login-json",
        json={"email": EDGE_SERVICE_EMAIL, "password": EDGE_SERVICE_PASSWORD},
        timeout=5,
    )
    resp.raise_for_status()
    return resp.json()["access_token"]


def sync_now() -> dict:
    """Attempt one synchronization pass. Returns a summary dict."""
    global _last_status
    _last_status["last_check"] = time.time()

    if not is_cloud_reachable():
        _last_status["online"] = False
        _last_status["last_error"] = "Cloud API unreachable"
        return {"online": False, "synced": 0, "failed": 0, "message": "Cloud API unreachable"}

    _last_status["online"] = True
    pending = database.get_pending_incidents()
    if not pending:
        return {"online": True, "synced": 0, "failed": 0, "message": "Nothing to sync"}

    try:
        token = _get_cloud_token()
    except Exception as exc:
        _last_status["last_error"] = f"Auth failed: {exc}"
        return {"online": True, "synced": 0, "failed": len(pending), "message": str(exc)}

    items = [
        {
            "client_uuid": row["client_uuid"],
            "category": row["category"],
            "description": row["description"],
            "latitude": row["latitude"],
            "longitude": row["longitude"],
            "location_name": row["location_name"],
            "severity": row["severity"],
            "created_at": row["created_at"],
        }
        for row in pending
    ]

    try:
        resp = requests.post(
            f"{CLOUD_API_URL}/api/sync/incidents",
            json={"source": "edge", "items": items},
            headers={"Authorization": f"Bearer {token}"},
            timeout=15,
        )
        resp.raise_for_status()
        data = resp.json()
    except Exception as exc:
        _last_status["last_error"] = str(exc)
        for row in pending:
            database.mark_failed(row["client_uuid"])
        return {"online": True, "synced": 0, "failed": len(pending), "message": str(exc)}

    synced = 0
    failed = 0
    for result in data["results"]:
        if result["status"] in ("SYNCED", "DUPLICATE_SKIPPED"):
            database.mark_synced(result["client_uuid"], result.get("incident_id"))
            synced += 1
        else:
            database.mark_failed(result["client_uuid"])
            failed += 1

    _last_status["last_sync"] = time.time()
    _last_status["last_error"] = None
    return {"online": True, "synced": synced, "failed": failed, "message": "Sync complete"}


def get_status() -> dict:
    counts = database.get_sync_counts()
    return {
        "cloud_online": _last_status["online"],
        "last_check": _last_status["last_check"],
        "last_sync": _last_status["last_sync"],
        "last_error": _last_status["last_error"],
        "local_counts": counts,
        "cloud_api_url": CLOUD_API_URL,
    }


def start_background_sync_loop():
    """Runs sync_now() every SYNC_INTERVAL_SECONDS in a daemon thread, so
    the edge server automatically pushes queued reports the moment
    connectivity to the cloud is restored, without any manual action."""
    def loop():
        while True:
            try:
                sync_now()
            except Exception:
                pass
            time.sleep(SYNC_INTERVAL_SECONDS)

    thread = threading.Thread(target=loop, daemon=True)
    thread.start()
