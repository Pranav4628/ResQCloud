"""
Seed script: populates the database with demo accounts and realistic
sample disaster data for Pune, Maharashtra (India) so the project can be
demonstrated immediately after setup.

Run with:  python -m app.seed
"""
from datetime import datetime, timedelta

from app.database.session import SessionLocal, engine, Base
from app.models.user import User, UserRole
from app.models.incident import Incident, IncidentStatus
from app.models.assignment import Assignment, AssignmentStatus
from app.models.sync_record import SyncRecord, SyncStatus
from app.utils.security import hash_password
from app.utils.timezone import get_ist_now
from app.ai.priority_classifier import priority_classifier
from app.ai.duplicate_detector import detect_duplicate, CandidateIncident

Base.metadata.create_all(bind=engine)

DEMO_ACCOUNTS = [
    {
        "name": "Admin User",
        "email": "admin@resqcloud.com",
        "password": "Admin@123",
        "role": UserRole.ADMIN,
        "phone": "9000000001",
    },
    {
        "name": "Ravi Responder",
        "email": "responder1@resqcloud.com",
        "password": "Responder@123",
        "role": UserRole.RESPONDER,
        "phone": "9000000002",
        # Based in Pune — will match Pune-area incidents via CITY_MATCH
        "primary_operating_state": "Maharashtra",
        "primary_operating_city": "Pune",
        # GPS coordinates: near Shivaji Nagar, Pune
        "current_latitude": 18.5308,
        "current_longitude": 73.8475,
    },
    {
        "name": "Sneha Responder",
        "email": "responder2@resqcloud.com",
        "password": "Responder@123",
        "role": UserRole.RESPONDER,
        "phone": "9000000003",
        # Based in Mumbai — will match Mumbai incidents, but can also be
        # suggested for Pune incidents if she happens to be nearby
        "primary_operating_state": "Maharashtra",
        "primary_operating_city": "Mumbai",
        # GPS coordinates: near Dadar, Mumbai
        "current_latitude": 19.0220,
        "current_longitude": 72.8396,
    },
    {
        "name": "Arjun Responder",
        "email": "responder3@resqcloud.com",
        "password": "Responder@123",
        "role": UserRole.RESPONDER,
        "phone": "9000000006",
        # Based in Pune, Viman Nagar area
        "primary_operating_state": "Maharashtra",
        "primary_operating_city": "Pune",
        # GPS: Viman Nagar, Pune — near Fire incident seeded at that location
        "current_latitude": 18.5679,
        "current_longitude": 73.9143,
    },
    {
        "name": "Amit Citizen",
        "email": "citizen1@resqcloud.com",
        "password": "Citizen@123",
        "role": UserRole.CITIZEN,
        "phone": "9000000004",
    },
    {
        "name": "Priya Citizen",
        "email": "citizen2@resqcloud.com",
        "password": "Citizen@123",
        "role": UserRole.CITIZEN,
        "phone": "9000000005",
    },
]

# Realistic sample incidents around Pune, Maharashtra
SAMPLE_INCIDENTS = [
    {
        "category": "Flood", "description": "Heavy waterlogging near Sinhagad Road, water entering ground floor shops rapidly",
        "lat": 18.4634, "lon": 73.8180, "loc": "Sinhagad Road, Pune", "status": IncidentStatus.VERIFIED,
    },
    {
        "category": "Fire", "description": "Fire breaking out in market area near Tulshibaug, spreading to nearby shops",
        "lat": 18.5158, "lon": 73.8567, "loc": "Tulshibaug Market, Pune", "status": IncidentStatus.ASSIGNED,
    },
    {
        "category": "Medical", "description": "Elderly person with severe chest pain and difficulty breathing at home",
        "lat": 18.5308, "lon": 73.8475, "loc": "Shivaji Nagar, Pune", "status": IncidentStatus.IN_PROGRESS,
    },
    {
        "category": "Accident", "description": "Two vehicle collision with injuries on Mumbai-Pune highway, one person unable to move leg",
        "lat": 18.5793, "lon": 73.7397, "loc": "Mumbai-Pune Expressway, near Baner", "status": IncidentStatus.REPORTED,
    },
    {
        "category": "Landslide", "description": "Loose soil and rocks falling near residential road after heavy rain, houses at risk",
        "lat": 18.4088, "lon": 73.8553, "loc": "Katraj Ghat Road, Pune", "status": IncidentStatus.REPORTED,
    },
    {
        "category": "Earthquake", "description": "Mild tremors felt across the city, no visible damage reported yet",
        "lat": 18.5204, "lon": 73.8567, "loc": "Pune City Center", "status": IncidentStatus.CLOSED,
    },
    {
        "category": "Flood", "description": "Water entering ground floor homes rapidly near riverside colony, families need evacuation",
        "lat": 18.5089, "lon": 73.8553, "loc": "Riverside Colony, Pune", "status": IncidentStatus.RESOLVED,
    },
    {
        "category": "Cyclone", "description": "Strong winds damaging rooftops, trees falling on power lines near residential area",
        "lat": 18.4967, "lon": 73.8517, "loc": "Kothrud, Pune", "status": IncidentStatus.VERIFIED,
    },
    {
        "category": "Fire", "description": "Small electrical fire in wiring at apartment complex, contained but needs inspection",
        "lat": 18.5679, "lon": 73.9143, "loc": "Viman Nagar, Pune", "status": IncidentStatus.RESOLVED,
    },
    {
        "category": "Medical", "description": "Person not breathing and unconscious after suspected heart attack, needs ambulance immediately",
        "lat": 18.5246, "lon": 73.8786, "loc": "Camp Area, Pune", "status": IncidentStatus.ASSIGNED,
    },
    {
        "category": "Flood", "description": "Flash flood sweeping away small vehicles near market water rising very fast",
        "lat": 18.4640, "lon": 73.8190, "loc": "Sinhagad Road (near Anand Nagar), Pune", "status": IncidentStatus.REPORTED,
    },
    {
        "category": "Other", "description": "Street light not working in residential area for a week, safety concern at night",
        "lat": 18.5362, "lon": 73.8930, "loc": "Kalyani Nagar, Pune", "status": IncidentStatus.REPORTED,
    },
]


def seed():
    db = SessionLocal()
    try:
        if db.query(User).count() > 0:
            print("Database already seeded. Skipping.")
            return

        users_by_email = {}
        for acc in DEMO_ACCOUNTS:
            user = User(
                name=acc["name"],
                email=acc["email"],
                password_hash=hash_password(acc["password"]),
                role=acc["role"],
                phone=acc["phone"],
                primary_operating_state=acc.get("primary_operating_state"),
                primary_operating_city=acc.get("primary_operating_city"),
                current_latitude=acc.get("current_latitude"),
                current_longitude=acc.get("current_longitude"),
                location_updated_at=get_ist_now() if acc.get("current_latitude") else None,
            )
            db.add(user)
            db.flush()
            users_by_email[acc["email"]] = user
        db.commit()

        citizens = [users_by_email["citizen1@resqcloud.com"], users_by_email["citizen2@resqcloud.com"]]
        responders = [
            users_by_email["responder1@resqcloud.com"],
            users_by_email["responder2@resqcloud.com"],
            users_by_email["responder3@resqcloud.com"],
        ]

        created_incidents = []
        for idx, item in enumerate(SAMPLE_INCIDENTS):
            existing_candidates = [
                CandidateIncident(
                    incident_id=inc.incident_id,
                    description=inc.description,
                    latitude=inc.latitude,
                    longitude=inc.longitude,
                    category=item["category"],
                )
                for inc in created_incidents
                if (inc.category.value if hasattr(inc.category, "value") else inc.category) == item["category"]
            ]
            dup_result = detect_duplicate(item["description"], item["lat"], item["lon"], item["category"], existing_candidates)
            priority_result = priority_classifier.predict(item["category"], item["description"])

            incident = Incident(
                user_id=citizens[idx % 2].user_id,
                category=item["category"],
                description=item["description"],
                priority=priority_result["priority"],
                status=item["status"],
                latitude=item["lat"],
                longitude=item["lon"],
                location_name=item["loc"],
                created_at=get_ist_now() - timedelta(hours=(len(SAMPLE_INCIDENTS) - idx) * 3),
                updated_at=get_ist_now(),
                is_duplicate=dup_result.is_duplicate,
                duplicate_of=dup_result.duplicate_of,
                duplicate_confidence=dup_result.confidence,
                synced=True,
            )
            db.add(incident)
            db.flush()
            created_incidents.append(incident)

            sync_record = SyncRecord(
                incident_id=incident.incident_id,
                sync_status=SyncStatus.SYNCED,
                last_attempt=incident.created_at,
                synced_at=incident.created_at,
                source="web",
            )
            db.add(sync_record)

            if item["status"] in (IncidentStatus.ASSIGNED, IncidentStatus.IN_PROGRESS, IncidentStatus.RESOLVED):
                assignment = Assignment(
                    incident_id=incident.incident_id,
                    responder_id=responders[idx % 2].user_id,
                    assigned_at=incident.created_at + timedelta(minutes=15),
                    status=AssignmentStatus.COMPLETED if item["status"] == IncidentStatus.RESOLVED else AssignmentStatus.IN_PROGRESS,
                )
                db.add(assignment)

        db.commit()
        print(f"Seeded {len(DEMO_ACCOUNTS)} users and {len(SAMPLE_INCIDENTS)} incidents successfully.")
        print("\nDemo login credentials:")
        for acc in DEMO_ACCOUNTS:
            city = acc.get("primary_operating_city", "")
            suffix = f"  [{city}]" if city else ""
            print(f"  {acc['role'].value:<10} | {acc['email']:<35} | {acc['password']}{suffix}")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
