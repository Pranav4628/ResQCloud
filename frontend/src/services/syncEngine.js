import api from './api'
import { getPendingIncidents, markSynced, updatePendingStatus } from './offlineDb'

/**
 * The Synchronization Engine.
 *
 * Takes everything sitting in the browser's IndexedDB "pending_incidents"
 * queue (created while offline) and pushes it, in one batch, to the cloud
 * API's /api/sync/incidents endpoint. Each item carries a client-generated
 * UUID, so if this function is called twice for the same item (e.g. sync
 * triggered again before the first response arrives), the backend will
 * simply report it as already synced instead of creating a duplicate.
 */
let syncInProgress = false
const listeners = new Set()

export function onSyncEvent(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

function emit(event) {
  listeners.forEach((cb) => cb(event))
}

export async function runSync() {
  if (syncInProgress) return { skipped: true }
  syncInProgress = true
  emit({ type: 'sync-start' })

  try {
    const pending = await getPendingIncidents()
    if (pending.length === 0) {
      emit({ type: 'sync-idle' })
      return { synced: 0, failed: 0 }
    }

    const items = pending.map((p) => ({
      client_uuid: p.client_uuid,
      category: p.category,
      description: p.description,
      latitude: p.latitude,
      longitude: p.longitude,
      location_name: p.location_name,
      severity: p.severity || null,
      created_at: p.created_at,
    }))

    const response = await api.post('/api/sync/incidents', {
      source: 'web-offline',
      items,
    })

    let synced = 0
    let failed = 0
    for (const result of response.data.results) {
      if (result.status === 'SYNCED' || result.status === 'DUPLICATE_SKIPPED') {
        await markSynced(result.client_uuid)
        synced += 1
      } else {
        await updatePendingStatus(result.client_uuid, 'FAILED')
        failed += 1
      }
    }

    emit({ type: 'sync-complete', synced, failed })
    return { synced, failed }
  } catch (err) {
    emit({ type: 'sync-error', error: err.message })
    return { synced: 0, failed: 0, error: err.message }
  } finally {
    syncInProgress = false
  }
}

/** Call once at app startup: automatically syncs whenever the browser
 * regains connectivity, and does an initial attempt on load. */
export function initAutoSync() {
  window.addEventListener('online', () => {
    runSync()
  })
  // Also poll periodically in case 'online' event is unreliable on some browsers
  setInterval(() => {
    if (navigator.onLine) runSync()
  }, 15000)
}
