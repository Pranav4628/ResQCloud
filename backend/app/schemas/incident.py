from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.models.incident import EmergencyCategory, SeverityLevel, IncidentStatus


class IncidentCreate(BaseModel):
    category: EmergencyCategory
    description: str = Field(..., min_length=5, max_length=2000)
    latitude: float
    longitude: float
    location_name: Optional[str] = None
    severity: Optional[SeverityLevel] = None
    # Offline support: client generates a UUID when created offline so that
    # re-submitting the same report during sync retries doesn't duplicate it.
    client_uuid: Optional[str] = None
    created_at: Optional[datetime] = None  # original offline creation time


class IncidentUpdateStatus(BaseModel):
    status: IncidentStatus


class IncidentOut(BaseModel):
    incident_id: str
    user_id: str
    category: EmergencyCategory
    description: str
    severity: Optional[SeverityLevel] = None
    priority: Optional[SeverityLevel] = None
    status: IncidentStatus
    latitude: float
    longitude: float
    location_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    is_duplicate: bool = False
    duplicate_of: Optional[str] = None
    duplicate_confidence: Optional[float] = None
    synced: bool = True

    class Config:
        from_attributes = True


class DuplicateCheckResult(BaseModel):
    is_duplicate: bool
    duplicate_of: Optional[str] = None
    confidence: float = 0.0
    matched_description: Optional[str] = None
