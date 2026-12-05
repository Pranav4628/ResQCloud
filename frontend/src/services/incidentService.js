import api from './api'
import { queueIncident, cacheIncidents, getCachedIncidents } from './offlineDb'

/**
 * Report a new emergency incident.
 *
 * If the browser is online, submits directly to the cloud API (fast path,
 * gets an immediate AI priority + duplicate-check result back).
 *
 * If the browser is offline, the report is written to the local
 * IndexedDB queue instead and will be pushed to the cloud automatically
 * by the Synchronization Engine once connectivity returns. The caller is
 * told which path was taken so the UI can show the right confirmation.
 */
export async function reportIncident(payload) {
  if (navigator.onLine) {
    try {
      const response = await api.post('/api/incidents', payload)
      return { mode: 'online', data: response.data }
    } catch (err) {
      // Network-level failure even though navigator.onLine said true
      // (e.g. captive portal, flaky connection) - fall back to queueing.
      if (!err.response) {
        const queued = await queueIncident(payload)
        return { mode: 'offline-queued', data: queued }
      }
      throw err
    }
  } else {
    const queued = await queueIncident(payload)
    return { mode: 'offline-queued', data: queued }
  }
}

export async function fetchMyIncidents() {
  if (navigator.onLine) {
    try {
      const response = await api.get('/api/incidents', { params: { mine: true } })
      await cacheIncidents(response.data)
      return response.data
    } catch (err) {
      return getCachedIncidents()
    }
  }
  return getCachedIncidents()
}

export async function fetchAllIncidents(params = {}) {
  const response = await api.get('/api/incidents', { params })
  return response.data
}

export async function fetchIncident(incidentId) {
  const response = await api.get(`/api/incidents/${incidentId}`)
  return response.data
}

export async function updateIncidentStatus(incidentId, status) {
  const response = await api.patch(`/api/incidents/${incidentId}/status`, { status })
  return response.data
}

export async function predictPriority(category, description) {
  const response = await api.post('/api/ai/predict-priority', { category, description })
  return response.data
}
