# ResQCloud — AI Modules Explained

Both AI modules live in `backend/app/ai/` and are pure Python/scikit-learn — no
external AI API calls, no API keys, fully explainable and runnable offline (as
required, since this is meant to help during connectivity outages, not depend on
more connectivity).

## 1. Emergency Priority Classification (`priority_classifier.py`)

### Goal
Given an incident's `category` and free-text `description`, predict one of
`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.

### Approach: hybrid ML + rule-based
1. **TF-IDF vectorization** (`sklearn.feature_extraction.text.TfidfVectorizer`,
   unigrams + bigrams) turns the description (with the category folded in as a
   prefix token, e.g. `category_fire building on fire...`) into a sparse numeric
   feature vector.
2. **Logistic Regression** (`sklearn.linear_model.LogisticRegression`) is trained
   on this vectorized text against the 4 priority labels, using a small curated
   dataset of 48 realistic disaster-report examples
   (`backend/app/ai/training_data.py`) — 12 examples per priority level, spanning
   all 8 emergency categories.
3. **Keyword-boost safety rule** — after the ML model predicts, the raw description
   is also checked against two keyword lists:
   - `CRITICAL_KEYWORDS` (e.g. "not breathing", "trapped", "collapsed", "drowning")
     — if any match, priority is forced to `CRITICAL` regardless of what the ML
     model said, with confidence 0.97.
   - `HIGH_KEYWORDS` (e.g. "severe", "evacuate", "chest pain") — if any match and
     the ML model predicted something lower than `HIGH`, priority is bumped up to
     `HIGH`.

### Why hybrid, not pure ML?
With only 48 training examples (appropriate for a reproducible academic project,
not a production system with historical data), a pure ML model can misclassify
sparse or unusual phrasing. The keyword-boost guarantees a safety floor: language
that is unambiguously life-threatening is never under-classified, even if the exact
wording wasn't in the training set. This hybrid pattern (statistical model + hard
safety rules) is a legitimate and common design in real medical/emergency triage
software, and is easy to defend and explain in a viva — you can always point to
`model_scores` in the response to show what the raw model thought before the rule
fired.

### Example
```
Input:  category=Fire, description="Building on fire, people trapped inside, not breathing"
Output: { "priority": "CRITICAL", "confidence": 0.97, "method": "keyword-rule-boost",
          "model_scores": {"CRITICAL": 0.464, "HIGH": 0.199, "LOW": 0.167, "MEDIUM": 0.170} }
```
```
Input:  category=Other, description="street light not working for a week"
Output: { "priority": "LOW", "confidence": 0.424, "method": "ml-model", ... }
```

### Where it's used
- `create_incident_with_ai()` runs it on every incident (online or synced from
  offline) before saving.
- `POST /api/ai/predict-priority` exposes it standalone so the "Report Emergency"
  form can show a **live AI priority preview** as the citizen types (debounced,
  500ms after typing stops).

---

## 2. Duplicate Incident Detection (`duplicate_detector.py`)

### Goal
When a new incident comes in, detect whether it's probably describing the same
real-world event as an incident reported recently (within 48 hours) in the same
category — a very common problem in real disaster response, where the same flood
or fire gets reported by dozens of different people.

### Approach: weighted combination of two signals

**1. Text similarity** — TF-IDF vectorizes the new description alongside all
same-category candidate descriptions, then computes cosine similarity
(`sklearn.metrics.pairwise.cosine_similarity`) between the new report and each
candidate.

**2. Location proximity** — Haversine formula computes the great-circle distance
(in km) between the new incident's coordinates and each candidate's coordinates.
This is converted to a 0–1 score that decays linearly to 0 at 5km apart
(`MAX_DISTANCE_KM_FOR_MATCH`).

**Combined confidence score:**
```
combined_score = 0.65 × text_similarity + 0.35 × location_score
```
The candidate with the highest combined score is selected. If that score is ≥ 0.55
(`DUPLICATE_CONFIDENCE_THRESHOLD`), the new incident is flagged as a likely
duplicate of that candidate, and both the matched incident's ID and the confidence
score are stored on the new incident (`is_duplicate`, `duplicate_of`,
`duplicate_confidence`).

### Why weight text more than location?
Two unrelated emergencies can happen very close together (e.g. a fire and a
medical emergency two streets apart), and one real emergency can be reported from
slightly different GPS coordinates by different phones. Weighting text similarity
higher, while still using location as a meaningful tie-breaker/filter, better
matches how a human dispatcher would reason: "are these two reports describing the
same thing?" — reading the text first, then checking if they're plausibly the same
place.

### Example (from live testing)
```
Existing incident: "Heavy waterlogging near Sinhagad Road, water entering ground
                     floor shops rapidly" @ (18.4634, 73.8180)
New incident:       "Heavy waterlogging near Sinhagad Road, water entering ground
                     floor shops rapidly and fast" @ (18.4635, 73.8181)
Result: is_duplicate=true, confidence=0.964
```

### Where it's used
- `create_incident_with_ai()` runs it on every incident before saving (same shared
  path for online and synced-offline reports).
- `POST /api/ai/check-duplicate` exposes it standalone for testing/demo purposes.
- Flagged duplicates are surfaced with a purple "Possible duplicate (XX%)" badge in
  the Citizen, Responder and Admin UIs, and shown in Admin's Manage Incidents table,
  so a human always makes the final call — the AI flags, it doesn't auto-merge or
  auto-delete.

### Tunable constants (top of `duplicate_detector.py`)
| Constant | Default | Meaning |
|---|---|---|
| `TEXT_SIMILARITY_WEIGHT` | 0.65 | Weight given to text similarity in the combined score |
| `LOCATION_WEIGHT` | 0.35 | Weight given to location proximity |
| `DUPLICATE_CONFIDENCE_THRESHOLD` | 0.55 | Minimum combined score to flag as duplicate |
| `MAX_DISTANCE_KM_FOR_MATCH` | 5.0 | Distance beyond which location contributes ~0 |

---

## Both modules are deterministic and lightweight
Both train in well under a second at API startup (no GPU, no large downloads, no
external AI API calls) — appropriate for something that needs to keep working
during a network outage, and easy to re-run/inspect for a viva demonstration.
