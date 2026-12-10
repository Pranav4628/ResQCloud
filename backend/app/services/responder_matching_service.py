"""
Responder Matching Service — AI-powered location-based assignment suggestions.

For a given incident, scores every available RESPONDER user using two signals:

  1. CITY_MATCH (Priority 1)
     The responder's Primary Operating City appears in the incident's
     location_name string (case-insensitive).  E.g. a responder based in
     "Mumbai" will match an incident whose location_name is
     "Near Dadar, Mumbai" or simply "Mumbai".

  2. PROXIMITY_MATCH (Priority 2)
     The great-circle distance between the incident's GPS coordinates and
     the responder's last-known current location is within
     PROXIMITY_RADIUS_KM (default 50 km).

  3. AVAILABLE (Priority 3)
     Responder is in the system but doesn't satisfy either signal above.
     Still shown so the admin can manually choose if needed.

Responders are returned sorted: CITY_MATCH first, then PROXIMITY_MATCH
(ascending by distance), then AVAILABLE.
"""
import os
import math
from typing import Optional

from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.models.user import User, UserRole
from app.models.incident import Incident

# Configurable via environment variable — 50 km default
PROXIMITY_RADIUS_KM: float = float(os.getenv("PROXIMITY_RADIUS_KM", "50"))

MATCH_PRIORITY = {"CITY_MATCH": 0, "PROXIMITY_MATCH": 1, "AVAILABLE": 2}


# ── Pydantic response model ───────────────────────────────────────────────────

class ResponderSuggestion(BaseModel):
    user_id: str
    name: str
    email: str
    phone: str
    primary_operating_state: Optional[str] = None
    primary_operating_city: Optional[str] = None
    current_latitude: Optional[float] = None
    current_longitude: Optional[float] = None
    location_updated_at: Optional[str] = None
    match_reason: str           # "CITY_MATCH" | "PROXIMITY_MATCH" | "AVAILABLE"
    distance_km: Optional[float] = None  # None for CITY_MATCH and AVAILABLE

    class Config:
        from_attributes = True


# ── Haversine distance (pure-Python, no extra dependency) ────────────────────

def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate the great-circle distance in kilometres between two points
    on the Earth using the Haversine formula.
    """
    R = 6371.0  # Earth radius in km
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


# ── Core matching function ────────────────────────────────────────────────────

def suggest_responders_for_incident(
    incident_id: str,
    db: Session,
) -> list[ResponderSuggestion]:
    """
    Return an ordered list of responders suitable for the given incident,
    ranked by CITY_MATCH → PROXIMITY_MATCH → AVAILABLE.

    Returns an empty list if the incident doesn't exist or no responders
    are registered.
    """
    incident: Optional[Incident] = (
        db.query(Incident).filter(Incident.incident_id == incident_id).first()
    )
    if incident is None:
        return []

    responders: list[User] = (
        db.query(User).filter(User.role == UserRole.RESPONDER).all()
    )
    if not responders:
        return []

    suggestions: list[ResponderSuggestion] = []

    for r in responders:
        match_reason = "AVAILABLE"
        distance_km: Optional[float] = None

        # ── Signal 1: City match ──────────────────────────────────────────────
        if r.primary_operating_city and incident.location_name:
            if r.primary_operating_city.lower() in incident.location_name.lower():
                match_reason = "CITY_MATCH"

        # ── Signal 2: Proximity match (only if not already a city match) ─────
        if (
            match_reason != "CITY_MATCH"
            and r.current_latitude is not None
            and r.current_longitude is not None
            and incident.latitude is not None
            and incident.longitude is not None
        ):
            dist = _haversine_km(
                incident.latitude, incident.longitude,
                r.current_latitude, r.current_longitude,
            )
            if dist <= PROXIMITY_RADIUS_KM:
                match_reason = "PROXIMITY_MATCH"
                distance_km = round(dist, 1)

        location_updated_str = (
            r.location_updated_at.isoformat() if r.location_updated_at else None
        )

        suggestions.append(
            ResponderSuggestion(
                user_id=r.user_id,
                name=r.name,
                email=r.email,
                phone=r.phone,
                primary_operating_state=r.primary_operating_state,
                primary_operating_city=r.primary_operating_city,
                current_latitude=r.current_latitude,
                current_longitude=r.current_longitude,
                location_updated_at=location_updated_str,
                match_reason=match_reason,
                distance_km=distance_km,
            )
        )

    # Sort: CITY_MATCH (0) → PROXIMITY_MATCH by distance (1) → AVAILABLE (2)
    suggestions.sort(
        key=lambda s: (
            MATCH_PRIORITY[s.match_reason],
            s.distance_km if s.distance_km is not None else float("inf"),
        )
    )

    return suggestions
