from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.incident import Incident, IncidentStatus
from app.models.user import User, UserRole
from app.models.assignment import Assignment
from app.schemas.incident import IncidentCreate, IncidentOut, IncidentUpdateStatus
from app.utils.deps import get_current_user, require_roles
from app.utils.timezone import get_ist_now
from app.services.incident_service import create_incident_with_ai

router = APIRouter(prefix="/api/incidents", tags=["Incidents"])


@router.post("", response_model=IncidentOut, status_code=201)
def create_incident(
    payload: IncidentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new incident report (normal online mode). Runs AI priority
    classification + duplicate detection synchronously."""
    if payload.client_uuid:
        existing = db.query(Incident).filter(Incident.client_uuid == payload.client_uuid).first()
        if existing:
            return existing  # idempotent - already created (e.g. retried request)

    incident = create_incident_with_ai(
        db=db,
        user_id=current_user.user_id,
        category=payload.category.value,
        description=payload.description,
        latitude=payload.latitude,
        longitude=payload.longitude,
        location_name=payload.location_name,
        severity=payload.severity.value if payload.severity else None,
        client_uuid=payload.client_uuid,
        created_at=payload.created_at,
        synced=True,
        source="web",
    )
    return incident


@router.get("", response_model=List[IncidentOut])
def list_incidents(
    status_filter: Optional[IncidentStatus] = Query(None, alias="status"),
    category: Optional[str] = None,
    mine: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Incident)

    if current_user.role == UserRole.CITIZEN or mine:
        query = query.filter(Incident.user_id == current_user.user_id)
    elif current_user.role == UserRole.RESPONDER:
        # Responders see incidents assigned to them
        assigned_ids = [
            a.incident_id for a in db.query(Assignment).filter(
                Assignment.responder_id == current_user.user_id
            ).all()
        ]
        query = query.filter(Incident.incident_id.in_(assigned_ids)) if assigned_ids else query.filter(False)
    # ADMIN sees everything

    if status_filter:
        query = query.filter(Incident.status == status_filter)
    if category:
        query = query.filter(Incident.category == category)

    return query.order_by(Incident.created_at.desc()).all()


@router.get("/{incident_id}", response_model=IncidentOut)
def get_incident(
    incident_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    incident = db.query(Incident).filter(Incident.incident_id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    if current_user.role == UserRole.CITIZEN and incident.user_id != current_user.user_id:
        raise HTTPException(status_code=403, detail="Not authorized to view this incident")

    return incident


@router.patch("/{incident_id}/status", response_model=IncidentOut)
def update_status(
    incident_id: str,
    payload: IncidentUpdateStatus,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.RESPONDER, UserRole.ADMIN)),
):
    incident = db.query(Incident).filter(Incident.incident_id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    if current_user.role == UserRole.RESPONDER:
        assignment = (
            db.query(Assignment)
            .filter(Assignment.incident_id == incident_id, Assignment.responder_id == current_user.user_id)
            .first()
        )
        if not assignment:
            raise HTTPException(status_code=403, detail="You are not assigned to this incident")

    incident.status = payload.status
    incident.updated_at = get_ist_now()
    db.commit()
    db.refresh(incident)
    return incident


@router.delete("/{incident_id}", status_code=204)
def delete_incident(
    incident_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    incident = db.query(Incident).filter(Incident.incident_id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    db.delete(incident)
    db.commit()
    return None
