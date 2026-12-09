import enum
import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, Enum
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
    phone = Column(String, nullable=True)
    created_at = Column(DateTime, default=get_ist_now)

    incidents = relationship(
        "Incident", back_populates="reporter", foreign_keys="Incident.user_id"
    )
    assignments = relationship(
        "Assignment", back_populates="responder", foreign_keys="Assignment.responder_id"
    )
