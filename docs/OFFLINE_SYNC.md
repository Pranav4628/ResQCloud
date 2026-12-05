# ResQCloud — Offline Synchronization Explained

## Why two offline layers?

| | Browser IndexedDB queue | Edge Server (SQLite) |
|---|---|---|
| Scope | One device/browser | An entire local site/network |
| Survives browser close? | Yes (IndexedDB persists) | Yes (it's a server process) |
| Works with zero internet for a whole location? | No — each device queues independently | Yes — one shared local node |
| Typical scenario | A citizen's phone loses signal for a few minutes | A relief camp/control room has no internet for hours |

Both funnel into the same cloud endpoint, `POST /api/sync/incidents`, so the Cloud
API and Admin dashboard don't need to know or care which path a report took.

## Key design: idempotency via `client_uuid`

Every incident created offline (in either layer) is assigned a UUID **on the client**
at creation time — not by the server. This is the linchpin of safe synchronization:

- If a sync request times out after the server actually saved the incident, the
  client doesn't know whether it succeeded. It's safe to retry the same batch.
- The server checks `Incident.client_uuid` for an existing row before creating a new
  one (`backend/app/routers/sync.py` and `backend/app/routers/incidents.py`). If
  found, it returns the existing incident instead of creating a duplicate —
  reported as `DUPLICATE_SKIPPED` rather than `SYNCED`, so the sync summary stays
  accurate.
- This is the same idempotency pattern used by real payment gateways ("idempotency
  keys") and is essential any time a network call might be retried.

## Browser side — IndexedDB (`frontend/src/services/offlineDb.js`)

Two object stores:
- **`pending_incidents`** (keyPath `client_uuid`) — the outbound queue. A report
  lives here from the moment it's created offline until the server confirms it was
  synced, at which point it's deleted from this store.
- **`cached_incidents`** (keyPath `incident_id`) — a read cache of the citizen's own
  server-confirmed incidents, so "My Reports" still renders something useful even
  if the citizen opens the app while offline.

## The Synchronization Engine (`frontend/src/services/syncEngine.js`)

```js
export async function runSync() {
  const pending = await getPendingIncidents()
  if (pending.length === 0) return
  const response = await api.post('/api/sync/incidents', {
    source: 'web-offline',
    items: pending.map(toSyncItem),
  })
  for (const result of response.data.results) {
    if (result.status === 'SYNCED' || result.status === 'DUPLICATE_SKIPPED') {
      await markSynced(result.client_uuid)   // remove from IndexedDB queue
    } else {
      await updatePendingStatus(result.client_uuid, 'FAILED')  // keep, flagged
    }
  }
}
```

Triggers:
1. **Immediately** on the browser's native `online` event (fires the instant
   connectivity returns).
2. **Every 15 seconds** as a fallback poll (some browsers/OSes don't fire `online`
   reliably, e.g. behind a captive portal).
3. **Manually** — clicking the Offline Mode pill in the navbar calls
   `triggerManualSync()`, useful for live demos.

## Edge server side (`edge/sync_service.py`)

The Edge server runs a **daemon background thread** started at FastAPI startup
(`start_background_sync_loop()`), independent of any HTTP request:

```python
def loop():
    while True:
        sync_now()
        time.sleep(SYNC_INTERVAL_SECONDS)   # default 20s
threading.Thread(target=loop, daemon=True).start()
```

`sync_now()`:
1. `GET {CLOUD_API_URL}/api/health` — cheap reachability probe with a 3s timeout.
2. If unreachable: marks status `online: False` and stops — no incidents are
   touched, they simply stay `PENDING`.
3. If reachable: logs in as a configured service account to get a JWT, then POSTs
   all locally `PENDING` rows as one batch to `/api/sync/incidents` with
   `source: "edge"`.
4. Updates each local row's `sync_status` based on the per-item result returned by
   the cloud.

This mirrors exactly how a real edge/gateway device (e.g. in IoT or telecom
edge-computing) would behave — attempt best-effort local operation always, and
opportunistically reconcile with the central system whenever a link is available.

## What happens to AI classification for offline-created incidents?

Nothing different — `create_incident_with_ai()` is the single shared code path used
by:
- `POST /api/incidents` (normal online creation)
- `POST /api/sync/incidents` (both offline sources, once they reach the cloud)

So priority classification and duplicate detection are always computed **once the
incident reaches the cloud**, using whatever other incidents exist in the cloud
database at that moment — not on the offline device itself (which would need to ship
the trained model to every browser, adding complexity without much benefit for a
college project). This is called out explicitly as a design decision, not an
oversight, in case it comes up in the viva.

## Preventing duplicate synchronization — summary

| Failure mode | Protection |
|---|---|
| Same batch POSTed twice (network retry) | `client_uuid` uniqueness check in `create_incident_with_ai` / sync router |
| Same report queued in two different browser tabs | Each tab shares the same IndexedDB, same `pending_incidents` store |
| Edge server restarted mid-sync | SQLite `sync_status` persists across restarts; unsynced rows remain `PENDING` and retry |
| Partial batch failure (3 of 5 items fail) | Each item is processed independently server-side; the response reports per-item status so only failed items stay queued |
