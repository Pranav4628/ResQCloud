from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.incident import Incident
from app.models.sync_record import SyncRecord, SyncStatus
from app.models.user import User, UserRole
from app.schemas.sync import SyncBatchRequest, SyncBatchResponse, SyncItemResult, SyncRecordOut
from app.utils.deps import get_current_user, require_roles
from app.utils.timezone import get_ist_now
from app.services.incident_service import create_incident_with_ai

router = APIRouter(prefix="/api/sync", tags=["Synchronization"])


@router.post("/incidents", response_model=SyncBatchResponse)
def sync_incidents(
    payload: SyncBatchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Core offline-synchronization endpoint.

    Accepts a batch of incidents that were created while offline (either
    queued in the browser's IndexedDB, or stored on the local Edge SQLite
    server) and persists each one to the cloud PostgreSQL database.

    Idempotency: each offline-created incident carries a client-generated
    `client_uuid`. If an incident with that client_uuid already exists in
    the cloud DB, it is NOT re-inserted — this prevents duplicate
    synchronization if the sync request is retried after a partial
    network failure.
    """
    results: List[SyncItemResult] = []
    synced_count = 0
    failed_count = 0

    for item in payload.items:
        try:
            existing = db.query(Incident).filter(Incident.client_uuid == item.client_uuid).first()
            if existing:
                results.append(SyncItemResult(
                    client_uuid=item.client_uuid,
                    status="DUPLICATE_SKIPPED",
                    incident_id=existing.incident_id,
                    message="Already synchronized previously",
                ))
                synced_count += 1
                continue

            incident = create_incident_with_ai(
                db=db,
                user_id=current_user.user_id,
                category=item.category,
                description=item.description,
                latitude=item.latitude,
                longitude=item.longitude,
                location_name=item.location_name,
                severity=item.severity,
                client_uuid=item.client_uuid,
                created_at=item.created_at,
                synced=True,
                source=payload.source,
            )
            results.append(SyncItemResult(
                client_uuid=item.client_uuid,
                status="SYNCED",
                incident_id=incident.incident_id,
                message="Synced successfully",
            ))
            synced_count += 1
        except Exception as exc:
            failed_count += 1
            results.append(SyncItemResult(
                client_uuid=item.client_uuid,
                status="FAILED",
                incident_id=None,
                message=str(exc),
            ))
            # Record failure for the admin sync-monitoring dashboard
            failure_record = SyncRecord(
                incident_id="unknown",
                sync_status=SyncStatus.FAILED,
                last_attempt=get_ist_now(),
                source=payload.source,
                error_message=str(exc),
            )
            db.add(failure_record)
            db.commit()

    return SyncBatchResponse(results=results, synced_count=synced_count, failed_count=failed_count)


@router.get("/status", response_model=List[SyncRecordOut])
def sync_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    """Admin view: monitor synchronization status across all incidents."""
    return db.query(SyncRecord).order_by(SyncRecord.last_attempt.desc()).limit(200).all()


@router.get("/summary")
def sync_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    total = db.query(SyncRecord).count()
    synced = db.query(SyncRecord).filter(SyncRecord.sync_status == SyncStatus.SYNCED).count()
    pending = db.query(SyncRecord).filter(SyncRecord.sync_status == SyncStatus.PENDING).count()
    failed = db.query(SyncRecord).filter(SyncRecord.sync_status == SyncStatus.FAILED).count()
    return {"total": total, "synced": synced, "pending": pending, "failed": failed}
