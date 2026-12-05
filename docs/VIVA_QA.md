# ResQCloud — Viva Questions & Answers

## Project overview

**Q: What problem does ResQCloud solve?**
A: During disasters (floods, earthquakes, cyclones, fires), internet connectivity is
often unreliable or completely down — exactly when emergency reporting matters
most. A cloud-only system fails silently in that situation. ResQCloud is
offline-first: citizens can report emergencies and responders can act on them even
with no internet, using local browser storage (IndexedDB) or a local Edge server
(SQLite), and everything automatically synchronizes to the central cloud database
the moment connectivity returns.

**Q: Why is this "cloud-edge" and not just "cloud"?**
A: The system has two tiers below the cloud: the browser itself (which queues data
locally via IndexedDB) and an optional Edge server (a second FastAPI instance with
its own SQLite database) that can serve an entire local site — like a relief camp
with shared Wi-Fi but no internet uplink — even when no single device could reach
the cloud on its own. Both tiers converge back to the same cloud API once a network
path exists.

**Q: Is any physical hardware (Arduino, Raspberry Pi, GPS module) used?**
A: No. This is intentionally software-only. "Edge" here means an ordinary server
process (FastAPI + SQLite) that could run on any laptop or low-cost PC — it
simulates the role a small edge device would play in a real deployment, without
requiring one for the demo.

---

## Architecture

**Q: Walk me through what happens when a citizen submits a report while online.**
A: The React form calls `reportIncident()`, which checks `navigator.onLine`. Since
it's `true`, it POSTs directly to `/api/incidents` via Axios with a JWT in the
Authorization header. FastAPI validates the payload with a Pydantic schema,
resolves the user from the token, then calls `create_incident_with_ai()`, which:
runs duplicate detection against recent same-category incidents, runs the AI
priority classifier, and saves the incident plus a sync record to PostgreSQL. The
response — including the AI-predicted priority — comes back to the form, which
shows a confirmation and redirects to "My Reports."

**Q: What happens if the same offline report gets synced twice?**
A: Every offline-created report gets a `client_uuid` generated on the device at
creation time (not by the server). The sync endpoint checks if an incident with
that `client_uuid` already exists before inserting; if it does, it returns
`DUPLICATE_SKIPPED` instead of creating a second row. This makes sync safe to retry
after a network failure, a core "idempotency" pattern used in real distributed
systems (e.g. payment processing).

**Q: How does role-based access control actually get enforced — is it just hiding
buttons in the UI?**
A: No — it's enforced server-side. Every protected FastAPI route uses a
`Depends(require_roles(...))` dependency that decodes and verifies the JWT, loads
the user, and checks their role before the handler body even runs. The frontend's
`ProtectedRoute` component additionally hides UI a role shouldn't see, but that's a
UX convenience, not the security boundary — even a Citizen calling an Admin
endpoint directly (e.g. via curl or Postman) with their own valid token gets a 403.

**Q: Why store all three roles in one `users` table instead of three tables?**
A: A user's role here is just an attribute, not a structurally different entity —
same fields (name, email, password, phone) apply to all three. One table keeps
joins simple (e.g. an incident's `user_id` foreign key works uniformly) and avoids
duplicating the login/auth logic three times.

---

## Offline & synchronization

**Q: What is IndexedDB, and why not just use localStorage?**
A: IndexedDB is a browser-native, asynchronous, transactional database — it can
store structured objects (not just strings like localStorage), handles much larger
data volumes, and supports indexes for efficient querying. For a queue of
potentially many pending emergency reports with retry/status tracking, it's the
appropriate browser storage primitive; localStorage would require manually
serializing/deserializing everything as JSON strings and has a much smaller storage
quota.

**Q: How does the app know when the internet comes back?**
A: Two mechanisms, used together for reliability: (1) the browser's native `online`
window event, which fires immediately when connectivity is restored, and (2) a
15-second fallback poll, because `online`/`offline` events aren't 100% reliable on
every OS/browser combination (e.g. behind a captive portal that appears connected
at the OS level but isn't actually reachable). Both trigger the same `runSync()`
function.

**Q: What's the difference between the browser's offline queue and the Edge
server, and when would you use each?**
A: The browser queue is per-device — it solves "my phone briefly lost signal."
The Edge server is per-location — it solves "this entire relief camp has no
internet at all, but people here still need to coordinate with each other." The
Edge server keeps working completely independently (its own local database) and
only talks to the cloud opportunistically in the background.

**Q: How does the Edge server know when the cloud is reachable again?**
A: A background daemon thread, started at FastAPI startup, runs a loop every
`EDGE_SYNC_INTERVAL_SECONDS` (default 20s): it does a lightweight
`GET /api/health` request to the cloud with a short timeout. If that succeeds, it
proceeds to authenticate and push all locally-pending incidents in one batch.

**Q: What happens to an incident's AI priority/duplicate status if it was created
offline?**
A: AI classification runs once, when the incident actually reaches the cloud
database (inside the same `create_incident_with_ai()` function used for online
incidents) — not on the offline device. This is a deliberate simplification: it
avoids needing to ship and keep the trained model in sync on every browser/edge
node, and duplicate detection specifically needs visibility into other incidents,
which an offline device by definition doesn't have.

**Q: Could two people submit the exact same emergency and have it silently
disappear because of duplicate detection?**
A: No — duplicate detection only *flags* a report (`is_duplicate = true`,
`duplicate_of = <id>`, `duplicate_confidence = 0.xx`), it never deletes or blocks
it. The report is still saved and visible; a human (Admin/Responder) makes the
final call on whether it's truly a duplicate. This is intentional — false positives
in an automatic-deletion system would be dangerous in an emergency context.

---

## AI modules

**Q: What machine learning model does the priority classifier use, and why?**
A: TF-IDF vectorization (unigrams + bigrams) feeding a Logistic Regression
classifier, trained on a curated 48-example dataset spanning all 4 priority
levels and 8 categories. Logistic Regression was chosen over something heavier
(e.g. a neural network) because with a small, hand-labeled dataset a simple linear
model is more appropriate, faster to train (sub-second, no GPU), and easier to
explain and debug in a viva — you can inspect `model_scores` to see exactly how
confident the model was in each class.

**Q: Isn't 48 training examples very small for a real ML model?**
A: Yes, and that's acknowledged deliberately — it's appropriate for a reproducible
academic demo, not a production system with months of historical incident data. To
compensate for the small dataset's blind spots, a rule-based keyword-boost layer
sits on top of the ML prediction: if the description contains unambiguous
life-threatening language (e.g. "not breathing", "trapped", "collapsed"), priority
is forced to CRITICAL regardless of the raw model output. This hybrid approach —
statistical model plus explainable safety rules — mirrors how real triage/decision
-support systems are built, and is a legitimate design choice, not a workaround.

**Q: How does duplicate detection work mathematically?**
A: Two signals are combined with fixed weights. Text similarity: TF-IDF vectors of
the new description and each candidate (same category, reported in the last 48
hours) are compared via cosine similarity. Location similarity: the Haversine
formula computes the great-circle distance in kilometers between the two incidents'
coordinates, converted to a 0-1 score that linearly decays to 0 at 5km apart. The
combined score is `0.65 × text_similarity + 0.35 × location_score`; if the best
match scores ≥ 0.55, it's flagged as a likely duplicate.

**Q: Why weight text similarity higher than location?**
A: Two different real emergencies can happen very close together geographically
(e.g. a fire and an unrelated medical emergency two streets apart) — proximity
alone is a weak duplicate signal. Conversely, the same real event reported by two
different people's phones can have slightly different GPS coordinates due to GPS
drift. Text content is the stronger signal for "are these describing the same
event", so it's weighted higher, with location acting as a supporting
signal/plausibility check.

**Q: Could this duplicate detection scale to millions of incidents?**
A: As implemented, it re-vectorizes candidates on every check, scoped to the same
category and a 48-hour window — fine for a demo/moderate scale, but a production
system handling millions of incidents would want a pre-built, incrementally
updated vector index (e.g. FAISS or a vector database) instead of rebuilding
TF-IDF vectors per request. This would be a reasonable "future work" answer if
asked about scaling.

**Q: Does the AI ever call an external API (like OpenAI)?**
A: No — everything runs locally via scikit-learn, with no external AI API calls,
no API keys, and no additional network dependency. This matters specifically for
this project: an emergency-response system's AI features shouldn't themselves
depend on internet connectivity to a third party.

---

## Database

**Q: Why UUIDs instead of auto-incrementing integer IDs?**
A: Because incidents can be created offline, on devices that have no way to
coordinate a globally unique auto-incrementing counter with the central database or
with each other. UUIDs (generated client-side with `crypto.randomUUID()` in the
browser, or `uuid.uuid4()` in Python on the Edge server) can be generated
independently on any device with essentially zero collision risk, which is exactly
what's needed for the `client_uuid` idempotency mechanism.

**Q: What's the difference between `severity` and `priority` on the Incident
table?**
A: `priority` is the AI-predicted value (LOW/MEDIUM/HIGH/CRITICAL) computed
automatically from the description and category — this is what drives the sorting
in the Admin's "Manage Incidents" triage view. `severity` is reserved as an
optional human-supplied value (e.g. a citizen or responder's own assessment) for
future extensibility; it exists in the schema but isn't currently populated by the
UI.

**Q: Why does the backend fall back to SQLite if PostgreSQL isn't available?**
A: Purely for development/demo convenience — it means the whole project can be
run and tested (including this viva) without requiring PostgreSQL to be installed
and configured first. In the Docker Compose deployment, PostgreSQL is always used
as intended by the project brief; the SQLite fallback only activates if the
configured `DATABASE_URL` is unreachable at startup.

---

## Frontend

**Q: Why Vite instead of Create React App?**
A: Vite offers much faster dev-server startup and hot-module-reload (using native
ES modules instead of bundling everything up front), and is the current standard
recommendation for new React projects — Create React App is effectively
deprecated/unmaintained.

**Q: Why Leaflet + OpenStreetMap instead of Google Maps?**
A: Per the project requirement to avoid paid APIs that require a credit card.
OpenStreetMap tiles are free and require no API key at all; Leaflet is a
lightweight, well-established open-source mapping library with a React binding
(`react-leaflet`) used here for both the location-picker (citizen reporting) and
the read-only incident map views (responder/admin).

**Q: How does the "AI priority preview" while typing work without spamming the
API on every keystroke?**
A: It's debounced — a 600ms timer resets on every keystroke, and only fires the
`/api/ai/predict-priority` call once typing pauses. It's also skipped entirely
while offline, since there'd be no point calling an unreachable API — the preview
simply doesn't show in that case, and the final AI classification still happens
once the report syncs to the cloud.

---

## Security / limitations (be upfront if asked)

**Q: Is this production-ready?**
A: No, and that's an honest, deliberate scoping decision for a college project.
Real authentication/authorization is implemented (JWT + bcrypt-hashed passwords +
server-enforced RBAC), but production hardening like refresh-token rotation, rate
limiting, email verification, HTTPS enforcement, and audit logging is out of scope.
CORS is currently wide open (`allow_origins=["*"]`) for ease of local demo/grading;
a production deployment would restrict this to the actual frontend origin.

**Q: What would you add if you had another semester?**
A: Push notifications for responders on new critical assignments, a
conflict-resolution UI for the rare case where the same incident gets
independently edited in two places before syncing, WebSocket-based live updates
instead of polling, and a larger/real historical dataset to retrain the AI
priority model on.
