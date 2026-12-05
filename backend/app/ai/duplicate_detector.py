"""
Duplicate Incident Detection module.

Detects whether a newly reported incident is likely a duplicate of an
already-existing incident using a combination of:

1. Text similarity - TF-IDF vectorization + cosine similarity between the
   new report's description and existing (recent, same-category) reports.
2. Location proximity - Haversine distance between the two incidents'
   coordinates. Reports that are far apart are very unlikely to describe
   the same real-world event even if the text is similar.

A combined confidence score is produced; if it exceeds a configurable
threshold the new incident is flagged as a probable duplicate of the
best-matching existing incident.
"""
import math
from dataclasses import dataclass
from typing import List, Optional

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Tunable thresholds
TEXT_SIMILARITY_WEIGHT = 0.65
LOCATION_WEIGHT = 0.35
DUPLICATE_CONFIDENCE_THRESHOLD = 0.55
MAX_DISTANCE_KM_FOR_MATCH = 5.0  # beyond this, location score contributes ~0


@dataclass
class CandidateIncident:
    incident_id: str
    description: str
    latitude: float
    longitude: float
    category: str


@dataclass
class DuplicateResult:
    is_duplicate: bool
    duplicate_of: Optional[str]
    confidence: float
    matched_description: Optional[str]
    text_similarity: float
    location_score: float


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c


def _location_score(distance_km: float) -> float:
    if distance_km >= MAX_DISTANCE_KM_FOR_MATCH:
        return 0.0
    # Linear decay: 0km -> 1.0 score, MAX_DISTANCE -> 0.0
    return max(0.0, 1.0 - (distance_km / MAX_DISTANCE_KM_FOR_MATCH))


def detect_duplicate(
    new_description: str,
    new_lat: float,
    new_lon: float,
    new_category: str,
    candidates: List[CandidateIncident],
) -> DuplicateResult:
    """Compare a new incident against a list of existing candidate incidents
    (typically: same category, reported within the last N hours) and return
    the best duplicate match, if any."""

    same_category_candidates = [c for c in candidates if c.category == new_category]
    if not same_category_candidates:
        return DuplicateResult(False, None, 0.0, None, 0.0, 0.0)

    corpus = [c.description for c in same_category_candidates] + [new_description]
    vectorizer = TfidfVectorizer(stop_words="english")
    try:
        tfidf_matrix = vectorizer.fit_transform(corpus)
    except ValueError:
        # Empty vocabulary (e.g. all stopwords) - no meaningful text signal
        return DuplicateResult(False, None, 0.0, None, 0.0, 0.0)

    new_vector = tfidf_matrix[-1]
    existing_vectors = tfidf_matrix[:-1]
    similarities = cosine_similarity(new_vector, existing_vectors)[0]

    best_score = -1.0
    best_idx = -1
    best_text_sim = 0.0
    best_loc_score = 0.0

    for idx, candidate in enumerate(same_category_candidates):
        text_sim = float(similarities[idx])
        distance = haversine_km(new_lat, new_lon, candidate.latitude, candidate.longitude)
        loc_score = _location_score(distance)
        combined = (TEXT_SIMILARITY_WEIGHT * text_sim) + (LOCATION_WEIGHT * loc_score)

        if combined > best_score:
            best_score = combined
            best_idx = idx
            best_text_sim = text_sim
            best_loc_score = loc_score

    if best_idx == -1:
        return DuplicateResult(False, None, 0.0, None, 0.0, 0.0)

    is_dup = best_score >= DUPLICATE_CONFIDENCE_THRESHOLD
    matched = same_category_candidates[best_idx]

    return DuplicateResult(
        is_duplicate=is_dup,
        duplicate_of=matched.incident_id if is_dup else None,
        confidence=round(best_score, 3),
        matched_description=matched.description if is_dup else None,
        text_similarity=round(best_text_sim, 3),
        location_score=round(best_loc_score, 3),
    )
