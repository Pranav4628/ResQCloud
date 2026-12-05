from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel

from app.schemas.incident import IncidentCreate
from app.models.sync_record import SyncStatus


class SyncIncidentItem(BaseModel):
    """A single queued incident coming from an offline client (browser
    IndexedDB queue or the Edge SQLite server)."""
    client_uuid: str
    category: str
    description: str
    latitude: float
    longitude: float
    location_name: Optional[str] = None
    severity: Optional[str] = None
    created_at: Optional[datetime] = None
    reporter_email: Optional[str] = None  # used by edge server to resolve user


class SyncBatchRequest(BaseModel):
    source: str = "web-offline"  # web-offline | edge
    items: List[SyncIncidentItem]


class SyncItemResult(BaseModel):
    client_uuid: str
    status: str  # SYNCED | FAILED | DUPLICATE_SKIPPED
    incident_id: Optional[str] = None
    message: Optional[str] = None


class SyncBatchResponse(BaseModel):
    results: List[SyncItemResult]
    synced_count: int
    failed_count: int


class SyncRecordOut(BaseModel):
    sync_id: str
    incident_id: str
    sync_status: SyncStatus
    last_attempt: Optional[datetime] = None
    synced_at: Optional[datetime] = None
    source: str

    class Config:
        from_attributes = True
