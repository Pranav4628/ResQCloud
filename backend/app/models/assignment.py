import enum
from datetime import datetime

from sqlalchemy import Column, String, DateTime, Enum, ForeignKey
from sqlalchemy.orm import relationship

from app.database.session import Base
from app.models.user import gen_uuid
from app.utils.timezone import get_ist_now


class AssignmentStatus(str, enum.Enum):
    ASSIGNED = "ASSIGNED"
    ACCEPTED = "ACCEPTED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


class Assignment(Base):
    __tablename__ = "assignments"

    assignment_id = Column(String, primary_key=True, default=gen_uuid)
    incident_id = Column(String, ForeignKey("incidents.incident_id"), nullable=False)
    responder_id = Column(String, ForeignKey("users.user_id"), nullable=False)
    assigned_at = Column(DateTime, default=get_ist_now)
    status = Column(Enum(AssignmentStatus), nullable=False, default=AssignmentStatus.ASSIGNED)

    incident = relationship("Incident", back_populates="assignments")
    responder = relationship("User", back_populates="assignments", foreign_keys=[responder_id])
