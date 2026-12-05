import enum
from datetime import datetime

from sqlalchemy import Column, String, DateTime, Enum, ForeignKey
from sqlalchemy.orm import relationship

from app.database.session import Base
from app.models.user import gen_uuid


class SyncStatus(str, enum.Enum):
    PENDING = "PENDING"
    SYNCING = "SYNCING"
    SYNCED = "SYNCED"
    FAILED = "FAILED"
    CONFLICT = "CONFLICT"


class SyncRecord(Base):
    __tablename__ = "sync_records"

    sync_id = Column(String, primary_key=True, default=gen_uuid)
    incident_id = Column(String, ForeignKey("incidents.incident_id"), nullable=False)
    sync_status = Column(Enum(SyncStatus), nullable=False, default=SyncStatus.PENDING)
    last_attempt = Column(DateTime, nullable=True)
    synced_at = Column(DateTime, nullable=True)
    source = Column(String, default="edge")  # edge | web-offline
    error_message = Column(String, nullable=True)

    incident = relationship("Incident", back_populates="sync_records")
