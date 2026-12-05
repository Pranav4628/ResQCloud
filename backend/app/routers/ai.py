from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.user import User
from app.ai.priority_classifier import priority_classifier
from app.ai.duplicate_detector import detect_duplicate
from app.utils.deps import get_current_user
from app.services.incident_service import get_recent_candidates

router = APIRouter(prefix="/api/ai", tags=["AI Modules"])


class PriorityCheckRequest(BaseModel):
    category: str
    description: str


class DuplicateCheckRequest(BaseModel):
    category: str
    description: str
    latitude: float
    longitude: float


@router.post("/predict-priority")
def predict_priority(payload: PriorityCheckRequest, current_user: User = Depends(get_current_user)):
    """Standalone endpoint so the frontend can show a live AI priority
    preview as the citizen types their report, before submission."""
    return priority_classifier.predict(payload.category, payload.description)


@router.post("/check-duplicate")
def check_duplicate(
    payload: DuplicateCheckRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    candidates = get_recent_candidates(db, payload.category)
    result = detect_duplicate(payload.description, payload.latitude, payload.longitude, payload.category, candidates)
    return {
        "is_duplicate": result.is_duplicate,
        "duplicate_of": result.duplicate_of,
        "confidence": result.confidence,
        "matched_description": result.matched_description,
        "text_similarity": result.text_similarity,
        "location_score": result.location_score,
    }
