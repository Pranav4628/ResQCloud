import api from './api'

export async function fetchResponders() {
  const response = await api.get('/api/users/responders')
  return response.data
}

export async function fetchUsers(role) {
  const response = await api.get('/api/users', { params: role ? { role } : {} })
  return response.data
}

export async function deleteUser(userId) {
  await api.delete(`/api/users/${userId}`)
}

export async function assignResponder(incidentId, responderId) {
  const response = await api.post('/api/assignments', {
    incident_id: incidentId,
    responder_id: responderId,
  })
  return response.data
}

export async function fetchMyAssignments() {
  const response = await api.get('/api/assignments')
  return response.data
}

export async function updateAssignmentStatus(assignmentId, status) {
  const response = await api.patch(`/api/assignments/${assignmentId}/status`, { status })
  return response.data
}

export async function fetchDashboardStats() {
  const response = await api.get('/api/dashboard/stats')
  return response.data
}

export async function generateReport() {
  const response = await api.post('/api/dashboard/reports/generate')
  return response.data
}

export async function fetchReports() {
  const response = await api.get('/api/dashboard/reports')
  return response.data
}

export async function fetchSyncStatus() {
  const response = await api.get('/api/sync/status')
  return response.data
}

export async function fetchSyncSummary() {
  const response = await api.get('/api/sync/summary')
  return response.data
}

/**
 * Fetch AI-ranked responder suggestions for a given incident.
 * Returns an array of ResponderSuggestion objects with match_reason,
 * distance_km, and full responder profile.
 */
export async function fetchSuggestedResponders(incidentId) {
  const response = await api.get(`/api/admin/suggested-responders/${incidentId}`)
  return response.data
}

/**
 * Update the current user's (responder's) real-time GPS location.
 */
export async function updateMyLocation(latitude, longitude) {
  const response = await api.patch('/api/auth/me/location', { latitude, longitude })
  return response.data
}
