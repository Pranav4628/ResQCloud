import enum
import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, Enum, Float, Index
from sqlalchemy.orm import relationship

from app.database.session import Base
from app.utils.timezone import get_ist_now


class UserRole(str, enum.Enum):
    CITIZEN = "CITIZEN"
    RESPONDER = "RESPONDER"
    ADMIN = "ADMIN"


def gen_uuid():
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    user_id = Column(String, primary_key=True, default=gen_uuid)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    role = Column(Enum(UserRole), nullable=False, default=UserRole.CITIZEN)

    # Phone is mandatory for all roles — critical for emergency coordination
    phone = Column(String, nullable=False)

    # ── Responder-only location fields ────────────────────────────────────────
    # Primary operating area: the state/city where this responder is primarily
    # deployed. Used for city-based AI matching ("CITY_MATCH").
    primary_operating_state = Column(String, nullable=True)
    primary_operating_city = Column(String, nullable=True)

    # Real-time location: captured on registration and updatable via dashboard.
    # Used for proximity-based AI matching ("PROXIMITY_MATCH").
    current_latitude = Column(Float, nullable=True)
    current_longitude = Column(Float, nullable=True)
    location_updated_at = Column(DateTime, nullable=True)
    # ─────────────────────────────────────────────────────────────────────────

    created_at = Column(DateTime, default=get_ist_now)

    incidents = relationship(
        "Incident", back_populates="reporter", foreign_keys="Incident.user_id"
    )
    assignments = relationship(
        "Assignment", back_populates="responder", foreign_keys="Assignment.responder_id"
    )

    __table_args__ = (
        # Partial index to speed up city-matching queries on RESPONDER rows only
        Index("ix_users_operating_city_responder", "primary_operating_city"),
    )
