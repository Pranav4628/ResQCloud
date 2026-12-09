import json
from datetime import datetime
from collections import Counter

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.incident import Incident, IncidentStatus
from app.models.user import User, UserRole
from app.models.report import Report
from app.utils.deps import require_roles
from app.utils.timezone import get_ist_now

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard & Reports"])


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    incidents = db.query(Incident).all()

    status_counts = Counter([i.status.value for i in incidents])
    category_counts = Counter([i.category.value for i in incidents])
    priority_counts = Counter([i.priority.value for i in incidents if i.priority])

    total_users = db.query(User).count()
    total_citizens = db.query(User).filter(User.role == UserRole.CITIZEN).count()
    total_responders = db.query(User).filter(User.role == UserRole.RESPONDER).count()

    duplicates_flagged = sum(1 for i in incidents if i.is_duplicate)

    return {
        "total_incidents": len(incidents),
        "status_breakdown": status_counts,
        "category_breakdown": category_counts,
        "priority_breakdown": priority_counts,
        "total_users": total_users,
        "total_citizens": total_citizens,
        "total_responders": total_responders,
        "duplicates_flagged": duplicates_flagged,
    }


@router.post("/reports/generate")
def generate_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    """Generate a dashboard summary report snapshot and persist it."""
    incidents = db.query(Incident).all()
    status_counts = Counter([i.status.value for i in incidents])
    category_counts = Counter([i.category.value for i in incidents])
    priority_counts = Counter([i.priority.value for i in incidents if i.priority])

    content = {
        "generated_at": get_ist_now().isoformat(),
        "total_incidents": len(incidents),
        "status_breakdown": dict(status_counts),
        "category_breakdown": dict(category_counts),
        "priority_breakdown": dict(priority_counts),
    }

    report = Report(
        incident_id=None,
        generated_by=current_user.user_id,
        report_type="DASHBOARD_SUMMARY",
        content=json.dumps(content),
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    return {"report_id": report.report_id, "generated_at": report.generated_at, "content": content}


@router.get("/reports")
def list_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    reports = db.query(Report).order_by(Report.generated_at.desc()).limit(50).all()
    return [
        {
            "report_id": r.report_id,
            "generated_by": r.generated_by,
            "generated_at": r.generated_at,
            "report_type": r.report_type,
            "content": json.loads(r.content) if r.content else None,
        }
        for r in reports
    ]
