import React, { useEffect, useState } from 'react'
import { fetchAllIncidents } from '../services/incidentService'
import { fetchResponders, assignResponder } from '../services/adminService'
import { PriorityBadge, StatusBadge, CategoryTag, Spinner, EmptyState } from '../components/Badges'
import { CATEGORIES, STATUSES, formatDateTime } from '../utils/constants'
import { Link } from 'react-router-dom'
import ResponderSuggestionPanel from '../components/ResponderSuggestionPanel'

export default function ManageIncidents() {
  const [incidents, setIncidents] = useState([])
  const [responders, setResponders] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [assigningId, setAssigningId] = useState(null)
  const [message, setMessage] = useState('')

  // AI suggestions panel state
  const [suggestionIncident, setSuggestionIncident] = useState(null)

  const load = async () => {
    setLoading(true)
    const params = {}
    if (statusFilter) params.status = statusFilter
    if (categoryFilter) params.category = categoryFilter
    const [i, r] = await Promise.all([fetchAllIncidents(params), fetchResponders()])
    setIncidents(i)
    setResponders(r)
    setLoading(false)
  }

  useEffect(() => { load() }, [statusFilter, categoryFilter])

  const handleAssign = async (incidentId, responderId) => {
    if (!responderId) return
    setAssigningId(incidentId)
    try {
      await assignResponder(incidentId, responderId)
      setMessage('Responder assigned successfully.')
      await load()
    } catch (err) {
      setMessage(err.response?.data?.detail || 'Failed to assign responder.')
    } finally {
      setAssigningId(null)
      setTimeout(() => setMessage(''), 3000)
    }
  }

  // Sort by priority severity descending for triage view
  const priorityRank = { CRITICAL: 3, HIGH: 2, MEDIUM: 1, LOW: 0 }
  const sorted = [...incidents].sort((a, b) => (priorityRank[b.priority] || -1) - (priorityRank[a.priority] || -1))

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ops-950">Manage Incidents</h1>
      <p className="mt-1 text-sm text-slate-500">
        Sorted by AI-predicted priority. Use "AI Suggestions" to assign the most suitable
        responder based on location matching.
      </p>

      <div className="mt-4 flex flex-wrap gap-3">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {message && <p className="mt-3 rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-700">{message}</p>}

      <div className="mt-4">
        {loading ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : sorted.length === 0 ? (
          <EmptyState title="No incidents match these filters" />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Reported</th>
                  <th className="px-4 py-3">Assign responder</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((incident) => (
                  <tr
                    key={incident.incident_id}
                    className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50"
                  >
                    <td className="px-4 py-3"><PriorityBadge priority={incident.priority} /></td>
                    <td className="px-4 py-3"><CategoryTag category={incident.category} /></td>
                    <td className="px-4 py-3 max-w-xs">
                      <Link
                        to={`/admin/incident/${incident.incident_id}`}
                        className="line-clamp-2 text-ops-900 hover:underline"
                      >
                        {incident.description}
                      </Link>
                      {incident.location_name && (
                        <span className="mt-0.5 block text-xs text-slate-400">
                          📍 {incident.location_name}
                        </span>
                      )}
                      {incident.is_duplicate && (
                        <span className="mt-1 block text-xs font-medium text-purple-600">
                          Possible duplicate
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={incident.status} /></td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500">
                      {formatDateTime(incident.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1.5">
                        {/* AI Suggestions button */}
                        <button
                          onClick={() => setSuggestionIncident(incident)}
                          className="flex items-center gap-1 rounded-lg border border-ops-600 bg-ops-50 px-2.5 py-1.5 text-xs font-semibold text-ops-800 hover:bg-ops-100 transition whitespace-nowrap"
                        >
                          🤖 AI Suggestions
                        </button>

                        {/* Manual dropdown fallback */}
                        <select
                          disabled={assigningId === incident.incident_id}
                          defaultValue=""
                          onChange={(e) => handleAssign(incident.incident_id, e.target.value)}
                          className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-600"
                        >
                          <option value="">Manual assign…</option>
                          {responders.map((r) => (
                            <option key={r.user_id} value={r.user_id}>{r.name}</option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* AI Suggestions modal panel */}
      {suggestionIncident && (
        <ResponderSuggestionPanel
          incident={suggestionIncident}
          onAssign={handleAssign}
          onClose={() => setSuggestionIncident(null)}
        />
      )}
    </div>
  )
}
