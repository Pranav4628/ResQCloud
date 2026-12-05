"""
ResQCloud Edge Server.

A lightweight, standalone FastAPI application backed by local SQLite
that can run on any laptop/PC at a local site (e.g. a relief camp or a
community Wi-Fi hotspot) with NO internet connection at all.

Citizens/responders on the same local network can still:
  - Submit emergency reports (saved to local SQLite instantly)
  - View the local queue of reports and their sync status

A background thread periodically checks whether the cloud API
(backend/) is reachable, and automatically pushes all pending local
reports to it once connectivity returns - this is the
"local data -> synchronization engine -> cloud API" pipeline.

Run with:  uvicorn edge.main:app --host 0.0.0.0 --port 9000
(run from the resqcloud/ project root so the `edge` package resolves)
"""
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from edge import database
from edge import sync_service

database.init_db()

app = FastAPI(
    title="ResQCloud Edge Server",
    description="Local offline-capable emergency reporting node. Works with zero internet connectivity.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class EdgeIncidentCreate(BaseModel):
    category: str
    description: str
    latitude: float
    longitude: float
    location_name: Optional[str] = None
    severity: Optional[str] = None
    reporter_name: Optional[str] = None
    reporter_phone: Optional[str] = None
    reporter_email: Optional[str] = None
    client_uuid: Optional[str] = None


@app.on_event("startup")
def startup_event():
    sync_service.start_background_sync_loop()


@app.get("/")
def root():
    return {"service": "ResQCloud Edge Server", "status": "running", "mode": "local-offline-capable"}


@app.get("/api/health")
def health():
    return {"status": "ok", "node": "edge"}


@app.post("/api/edge/incidents", status_code=201)
def create_local_incident(payload: EdgeIncidentCreate):
    """Save an emergency report to the local SQLite DB immediately. This
    works with zero internet connectivity - it never calls the cloud."""
    client_uuid = database.insert_incident(payload.dict())
    return {"client_uuid": client_uuid, "message": "Saved locally. Will sync to cloud automatically when online."}


@app.get("/api/edge/incidents")
def list_local_incidents():
    return database.get_all_incidents()


@app.get("/api/edge/sync-status")
def sync_status():
    return sync_service.get_status()


@app.post("/api/edge/sync-now")
def trigger_sync():
    result = sync_service.sync_now()
    return result
