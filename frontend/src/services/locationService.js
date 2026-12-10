/**
 * locationService.js
 *
 * Fetches Indian states and cities from the ResQCloud backend for
 * the registration form cascading dropdowns.
 */
import api from './api'

/** Return the full list of Indian states and union territories. */
export async function fetchStates() {
  const res = await api.get('/api/locations/states')
  return res.data.states   // string[]
}

/**
 * Return major cities for the given state.
 * Returns [] if the state is not found (graceful fallback — user can type).
 */
export async function fetchCitiesForState(state) {
  try {
    const res = await api.get(`/api/locations/cities/${encodeURIComponent(state)}`)
    return res.data.cities  // string[]
  } catch {
    return []
  }
}

/**
 * Ask the browser for the user's current GPS coordinates.
 * Resolves with { latitude, longitude } or rejects with an error message.
 *
 * Uses an 8-second timeout (matches ReportIncident logic) — laptops
 * without GPS chips fail fast to avoid blocking the registration flow.
 */
export function captureCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser.'))
      return
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        })
      },
      (err) => {
        const messages = {
          1: 'Location access denied. Please enable it in your browser settings.',
          2: 'Location unavailable. You can skip this — it can be updated later.',
          3: 'Location request timed out. You can skip this — it can be updated later.',
        }
        reject(new Error(messages[err.code] || 'Could not get location.'))
      },
      { timeout: 8000, maximumAge: 0, enableHighAccuracy: true },
    )
  })
}
