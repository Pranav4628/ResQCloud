import enum
from datetime import datetime

from sqlalchemy import Column, String, DateTime, Enum, Float, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship

from app.database.session import Base
from app.models.user import gen_uuid
from app.utils.timezone import get_ist_now


class EmergencyCategory(str, enum.Enum):
    MEDICAL = "Medical"
    FIRE = "Fire"
    FLOOD = "Flood"
    EARTHQUAKE = "Earthquake"
    ACCIDENT = "Accident"
    LANDSLIDE = "Landslide"
    CYCLONE = "Cyclone"
    OTHER = "Other"


class SeverityLevel(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class IncidentStatus(str, enum.Enum):
    REPORTED = "REPORTED"
    VERIFIED = "VERIFIED"
    ASSIGNED = "ASSIGNED"
    IN_PROGRESS = "IN_PROGRESS"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"


class Incident(Base):
    __tablename__ = "incidents"

    incident_id = Column(String, primary_key=True, default=gen_uuid)
    user_id = Column(String, ForeignKey("users.user_id"), nullable=False)
    category = Column(Enum(EmergencyCategory), nullable=False)
    description = Column(Text, nullable=False)
    severity = Column(Enum(SeverityLevel), nullable=True)
    priority = Column(Enum(SeverityLevel), nullable=True)  # AI-predicted priority
    status = Column(Enum(IncidentStatus), nullable=False, default=IncidentStatus.REPORTED)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    location_name = Column(String, nullable=True)
    created_at = Column(DateTime, default=get_ist_now)
    updated_at = Column(DateTime, default=get_ist_now, onupdate=get_ist_now)

    # Offline-first bookkeeping
    client_uuid = Column(String, nullable=True, unique=True, index=True)  # generated offline on device
    is_duplicate = Column(Boolean, default=False)
    duplicate_of = Column(String, ForeignKey("incidents.incident_id"), nullable=True)
    duplicate_confidence = Column(Float, nullable=True)
    synced = Column(Boolean, default=True)  # False means came from edge and pending review

    reporter = relationship("User", back_populates="incidents", foreign_keys=[user_id])
    assignments = relationship("Assignment", back_populates="incident")
    sync_records = relationship("SyncRecord", back_populates="incident")
    reports = relationship("Report", back_populates="incident")
