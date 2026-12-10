from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field, model_validator

from app.models.user import UserRole


class UserCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6)
    # Phone is now mandatory for all roles
    phone: str = Field(..., min_length=7, max_length=20,
                       description="Contact phone number — required for emergency coordination")
    role: UserRole = UserRole.CITIZEN

    # Responder-only location fields
    primary_operating_state: Optional[str] = None
    primary_operating_city: Optional[str] = None
    current_latitude: Optional[float] = None
    current_longitude: Optional[float] = None

    @model_validator(mode="after")
    def validate_responder_fields(self) -> "UserCreate":
        """
        Responders must provide their primary operating state and city.
        Citizens and admins do not need location fields.
        """
        if self.role == UserRole.RESPONDER:
            if not self.primary_operating_state or not self.primary_operating_state.strip():
                raise ValueError(
                    "Primary Operating State is required for Emergency Responders."
                )
            if not self.primary_operating_city or not self.primary_operating_city.strip():
                raise ValueError(
                    "Primary Operating City is required for Emergency Responders."
                )
        return self


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    user_id: str
    name: str
    email: str
    role: UserRole
    phone: str
    primary_operating_state: Optional[str] = None
    primary_operating_city: Optional[str] = None
    current_latitude: Optional[float] = None
    current_longitude: Optional[float] = None
    location_updated_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class UserUpdateRole(BaseModel):
    role: UserRole


class UserUpdateLocation(BaseModel):
    """Used by responders to update their real-time coordinates."""
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
