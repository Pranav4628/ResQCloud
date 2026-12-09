from datetime import datetime, timedelta
from typing import Optional

from sqlalchemy.orm import Session

from app.ai.priority_classifier import priority_classifier
from app.ai.duplicate_detector import detect_duplicate, CandidateIncident
from app.models.incident import Incident, IncidentStatus
from app.models.sync_record import SyncRecord, SyncStatus
from app.utils.timezone import get_ist_now


def get_recent_candidates(db: Session, category: str, hours: int = 48):
    cutoff = get_ist_now() - timedelta(hours=hours)
    incidents = (
        db.query(Incident)
        .filter(Incident.category == category)
        .filter(Incident.created_at >= cutoff)
        .all()
    )
    return [
        CandidateIncident(
            incident_id=i.incident_id,
            description=i.description,
            latitude=i.latitude,
            longitude=i.longitude,
            category=i.category.value if hasattr(i.category, "value") else i.category,
        )
        for i in incidents
    ]


def create_incident_with_ai(
    db: Session,
    user_id: str,
    category: str,
    description: str,
    latitude: float,
    longitude: float,
    location_name: Optional[str],
    severity: Optional[str] = None,
    client_uuid: Optional[str] = None,
    created_at: Optional[datetime] = None,
    synced: bool = True,
    source: str = "web",
) -> Incident:
    """Central incident creation path used by both the normal online API
    and the offline synchronization endpoint. Runs AI priority
    classification and duplicate detection before persisting."""

    # 1. Duplicate detection against recent same-category incidents
    candidates = get_recent_candidates(db, category)
    dup_result = detect_duplicate(description, latitude, longitude, category, candidates)

    # 2. AI priority classification
    priority_result = priority_classifier.predict(category, description)

    incident = Incident(
        user_id=user_id,
        category=category,
        description=description,
        severity=severity,
        priority=priority_result["priority"],
        status=IncidentStatus.REPORTED,
        latitude=latitude,
        longitude=longitude,
        location_name=location_name,
        created_at=created_at or get_ist_now(),
        updated_at=get_ist_now(),
        client_uuid=client_uuid,
        is_duplicate=dup_result.is_duplicate,
        duplicate_of=dup_result.duplicate_of,
        duplicate_confidence=dup_result.confidence,
        synced=synced,
    )
    db.add(incident)
    db.commit()
    db.refresh(incident)

    # 3. Create a sync record for traceability (even for online-created
    # incidents, so the admin sync dashboard has a complete picture).
    sync_record = SyncRecord(
        incident_id=incident.incident_id,
        sync_status=SyncStatus.SYNCED,
        last_attempt=get_ist_now(),
        synced_at=get_ist_now(),
        source=source,
    )
    db.add(sync_record)
    db.commit()

    return incident
