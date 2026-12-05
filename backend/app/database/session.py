"""
Database session management.

ResQCloud's cloud backend is designed to run against PostgreSQL in
production/Docker (see docker-compose.yml), but for local development and
quick demos without a running Postgres instance, it will transparently fall
back to a local SQLite file if DATABASE_URL is not set or Postgres is
unreachable. This keeps the project easy to run for a college demo while
still being "real" PostgreSQL architecture when deployed via Docker.
"""
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://resqcloud:resqcloud@localhost:5432/resqcloud",
)

FALLBACK_SQLITE_URL = "sqlite:///./resqcloud_local.db"

connect_args = {}
engine = None

def _build_engine(url: str):
    args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    return create_engine(url, connect_args=args, pool_pre_ping=True)

try:
    engine = _build_engine(DATABASE_URL)
    # Test the connection eagerly so we can fall back cleanly.
    with engine.connect():
        pass
    ACTIVE_DATABASE_URL = DATABASE_URL
except Exception:
    engine = _build_engine(FALLBACK_SQLITE_URL)
    ACTIVE_DATABASE_URL = FALLBACK_SQLITE_URL

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
