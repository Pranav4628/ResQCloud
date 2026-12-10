"""
Locations router — exposes Indian states and cities for registration dropdowns.
No authentication required; this is static reference data.
"""
from fastapi import APIRouter, HTTPException
from app.data.indian_locations import get_states, get_cities_for_state

router = APIRouter(prefix="/api/locations", tags=["Locations"])


@router.get("/states")
def list_states():
    """Return all Indian states and union territories."""
    return {"states": get_states()}


@router.get("/cities/{state}")
def list_cities(state: str):
    """
    Return major cities for the given state.
    Returns 404 if the state name is not recognised (typo guard).
    Responders can still type a custom city — this endpoint just
    populates the dropdown options.
    """
    cities = get_cities_for_state(state)
    if not cities:
        raise HTTPException(
            status_code=404,
            detail=f"No cities found for state '{state}'. "
                   "If your state is correct, please type your city manually."
        )
    return {"state": state, "cities": cities}
