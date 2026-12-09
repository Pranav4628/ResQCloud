from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.assignment import Assignment
from app.models.incident import Incident, IncidentStatus
from app.models.user import User, UserRole
from app.schemas.assignment import AssignmentCreate, AssignmentOut, AssignmentUpdateStatus
from app.utils.deps import get_current_user, require_roles
from app.utils.timezone import get_ist_now

router = APIRouter(prefix="/api/assignments", tags=["Assignments"])


@router.post("", response_model=AssignmentOut, status_code=201)
def create_assignment(
    payload: AssignmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    incident = db.query(Incident).filter(Incident.incident_id == payload.incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    responder = db.query(User).filter(
        User.user_id == payload.responder_id, User.role == UserRole.RESPONDER
    ).first()
    if not responder:
        raise HTTPException(status_code=404, detail="Responder not found")

    assignment = Assignment(incident_id=payload.incident_id, responder_id=payload.responder_id)
    db.add(assignment)

    incident.status = IncidentStatus.ASSIGNED
    incident.updated_at = get_ist_now()

    db.commit()
    db.refresh(assignment)
    return assignment


@router.get("", response_model=List[AssignmentOut])
def list_assignments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Assignment)
    if current_user.role == UserRole.RESPONDER:
        query = query.filter(Assignment.responder_id == current_user.user_id)
    elif current_user.role == UserRole.CITIZEN:
        raise HTTPException(status_code=403, detail="Not authorized")
    return query.order_by(Assignment.assigned_at.desc()).all()


@router.patch("/{assignment_id}/status", response_model=AssignmentOut)
def update_assignment_status(
    assignment_id: str,
    payload: AssignmentUpdateStatus,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.RESPONDER, UserRole.ADMIN)),
):
    assignment = db.query(Assignment).filter(Assignment.assignment_id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")

    if current_user.role == UserRole.RESPONDER and assignment.responder_id != current_user.user_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    assignment.status = payload.status
    db.commit()
    db.refresh(assignment)
    return assignment
