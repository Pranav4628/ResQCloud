from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.session import Base, engine, ACTIVE_DATABASE_URL
from app.routers import auth, incidents, assignments, users, sync, dashboard, ai, locations, admin

# Create all tables on startup (idempotent). For a production rollout you
# would use Alembic migrations instead, but for a college project this
# keeps setup to a single command.
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="ResQCloud API",
    description=(
        "Offline-First Cloud-Edge Platform for Disaster Response and "
        "Emergency Coordination. Provides REST APIs for citizens, "
        "emergency responders and administrators, plus AI-powered "
        "priority classification and duplicate incident detection, and "
        "an offline-synchronization endpoint for the Edge server and the "
        "web app's IndexedDB queue."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # college demo: open CORS. Restrict in production.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(incidents.router)
app.include_router(assignments.router)
app.include_router(users.router)
app.include_router(sync.router)
app.include_router(dashboard.router)
app.include_router(ai.router)
app.include_router(locations.router)
app.include_router(admin.router)


@app.get("/")
def root():
    return {
        "service": "ResQCloud Cloud API",
        "status": "running",
        "database": "PostgreSQL" if "postgresql" in ACTIVE_DATABASE_URL else "SQLite (local fallback)",
        "docs": "/docs",
    }


@app.get("/api/health")
def health_check():
    return {"status": "ok"}
