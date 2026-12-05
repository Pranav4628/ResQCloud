import { openDB } from 'idb'

/**
 * IndexedDB-backed offline storage.
 *
 * When a citizen submits an emergency report while offline, it is written
 * immediately to the `pending_incidents` object store (so nothing is ever
 * lost even if the browser tab is closed). It also gets cached into
 * `cached_incidents` so the citizen can still see "their" reports in the
 * UI before they've reached the server.
 *
 * The Synchronization Engine (services/syncEngine.js) reads from
 * `pending_incidents`, pushes each item to the cloud API's
 * /api/sync/incidents endpoint, and removes it from the queue once the
 * server confirms it was synced.
 */
const DB_NAME = 'resqcloud_offline_db'
const DB_VERSION = 1

export const STORE_PENDING = 'pending_incidents'
export const STORE_CACHED = 'cached_incidents'

let dbPromise = null

export function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_PENDING)) {
          const store = db.createObjectStore(STORE_PENDING, { keyPath: 'client_uuid' })
          store.createIndex('sync_status', 'sync_status')
        }
        if (!db.objectStoreNames.contains(STORE_CACHED)) {
          db.createObjectStore(STORE_CACHED, { keyPath: 'incident_id' })
        }
      },
    })
  }
  return dbPromise
}

function generateClientUuid() {
  if (crypto.randomUUID) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

/** Queue a new incident report locally (used when the device is offline). */
export async function queueIncident(incidentData) {
  const db = await getDb()
  const client_uuid = generateClientUuid()
  const record = {
    ...incidentData,
    client_uuid,
    sync_status: 'PENDING',
    created_at: new Date().toISOString(),
    queued_at: new Date().toISOString(),
  }
  await db.put(STORE_PENDING, record)
  return record
}

export async function getPendingIncidents() {
  const db = await getDb()
  return db.getAll(STORE_PENDING)
}

export async function getPendingCount() {
  const db = await getDb()
  return db.count(STORE_PENDING)
}

export async function markSynced(client_uuid) {
  const db = await getDb()
  await db.delete(STORE_PENDING, client_uuid)
}

export async function updatePendingStatus(client_uuid, status) {
  const db = await getDb()
  const record = await db.get(STORE_PENDING, client_uuid)
  if (record) {
    record.sync_status = status
    await db.put(STORE_PENDING, record)
  }
}

/** Cache server-confirmed incidents locally so citizens can browse their
 * own report history even while offline. */
export async function cacheIncidents(incidents) {
  const db = await getDb()
  const tx = db.transaction(STORE_CACHED, 'readwrite')
  await Promise.all(incidents.map((i) => tx.store.put(i)))
  await tx.done
}

export async function getCachedIncidents() {
  const db = await getDb()
  return db.getAll(STORE_CACHED)
}
