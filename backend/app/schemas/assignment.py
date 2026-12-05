from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from app.models.assignment import AssignmentStatus


class AssignmentCreate(BaseModel):
    incident_id: str
    responder_id: str


class AssignmentUpdateStatus(BaseModel):
    status: AssignmentStatus


class AssignmentOut(BaseModel):
    assignment_id: str
    incident_id: str
    responder_id: str
    assigned_at: datetime
    status: AssignmentStatus

    class Config:
        from_attributes = True
