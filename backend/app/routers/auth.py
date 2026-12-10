from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserOut, Token, UserLogin, UserUpdateLocation
from app.utils.security import hash_password, verify_password, create_access_token
from app.utils.deps import get_current_user, require_roles
from app.models.user import UserRole
from app.utils.timezone import get_ist_now

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email is already registered")

    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        phone=payload.phone,
        # Responder-specific location fields
        primary_operating_state=payload.primary_operating_state,
        primary_operating_city=payload.primary_operating_city,
        current_latitude=payload.current_latitude,
        current_longitude=payload.current_longitude,
        location_updated_at=get_ist_now() if payload.current_latitude is not None else None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """Standard OAuth2 password-flow login (used by Swagger UI /docs)."""
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token({"sub": user.user_id, "role": user.role.value})
    return Token(access_token=token, user=user)


@router.post("/login-json", response_model=Token)
def login_json(payload: UserLogin, db: Session = Depends(get_db)):
    """JSON-body login used by the React frontend."""
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    token = create_access_token({"sub": user.user_id, "role": user.role.value})
    return Token(access_token=token, user=user)


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/me/location", response_model=UserOut)
def update_my_location(
    payload: UserUpdateLocation,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.RESPONDER)),
):
    """
    Responders can update their real-time GPS coordinates from their
    dashboard. This improves proximity-based AI assignment suggestions.
    """
    current_user.current_latitude = payload.latitude
    current_user.current_longitude = payload.longitude
    current_user.location_updated_at = get_ist_now()
    db.commit()
    db.refresh(current_user)
    return current_user
