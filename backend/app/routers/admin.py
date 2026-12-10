"""
Admin router — provides AI-powered responder suggestions and other
admin-only helpers that don't belong in the assignments or incidents
routers.
"""
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.incident import Incident
from app.models.user import User, UserRole
from app.schemas.user import UserOut
from app.services.responder_matching_service import (
    ResponderSuggestion,
    suggest_responders_for_incident,
)
from app.utils.deps import require_roles

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get(
    "/suggested-responders/{incident_id}",
    response_model=List[ResponderSuggestion],
)
def get_suggested_responders(
    incident_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    """
    Return an AI-ranked list of responders suitable for a given incident.

    Ranking logic (highest to lowest priority):
      1. CITY_MATCH — responder's Primary Operating City appears in the
         incident's location name.
      2. PROXIMITY_MATCH — responder's current GPS location is within
         PROXIMITY_RADIUS_KM (default 50 km) of the incident.
      3. AVAILABLE — responder is in the system but neither condition above
         is met; shown so the admin can still manually assign anyone.

    Returns an empty list when no responders are registered.
    Returns 404 when the incident_id is not found.
    """
    incident = db.query(Incident).filter(Incident.incident_id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    return suggest_responders_for_incident(incident_id, db)


@router.get("/responders", response_model=List[UserOut])
def list_responders(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    """Return all registered responders. Used by the admin's assign dropdown."""
    return db.query(User).filter(User.role == UserRole.RESPONDER).all()
