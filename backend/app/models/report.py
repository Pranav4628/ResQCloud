from datetime import datetime

from sqlalchemy import Column, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship

from app.database.session import Base
from app.models.user import gen_uuid
from app.utils.timezone import get_ist_now


class Report(Base):
    __tablename__ = "reports"

    report_id = Column(String, primary_key=True, default=gen_uuid)
    incident_id = Column(String, ForeignKey("incidents.incident_id"), nullable=True)
    generated_by = Column(String, ForeignKey("users.user_id"), nullable=False)
    generated_at = Column(DateTime, default=get_ist_now)
    report_type = Column(String, default="INCIDENT_SUMMARY")  # INCIDENT_SUMMARY | DASHBOARD_SUMMARY
    content = Column(Text, nullable=True)  # JSON-serialized report payload

    incident = relationship("Incident", back_populates="reports")
