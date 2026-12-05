import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { fetchIncident, updateIncidentStatus } from '../services/incidentService'
import { PriorityBadge, StatusBadge, CategoryTag, Spinner, Button } from '../components/Badges'
import { IncidentMapView } from '../components/MapView'
import { formatDateTime, STATUSES } from '../utils/constants'
import { useAuth } from '../hooks/useAuth'

export default function IncidentDetail() {
  const { incidentId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [incident, setIncident] = useState(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const data = await fetchIncident(incidentId)
      setIncident(data)
    } catch (err) {
      setError('Unable to load incident. It may not exist or you may not have access.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [incidentId])

  const canUpdateStatus = user.role === 'RESPONDER' || user.role === 'ADMIN'

  const handleStatusChange = async (newStatus) => {
    setUpdating(true)
    try {
      const updated = await updateIncidentStatus(incidentId, newStatus)
      setIncident(updated)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update status.')
    } finally {
      setUpdating(false)
    }
  }

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>
  if (error) return <div className="mx-auto max-w-2xl px-4 py-12"><p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p></div>
  if (!incident) return null

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <button onClick={() => navigate(-1)} className="text-sm text-slate-500 hover:text-ops-800">&larr; Back</button>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryTag category={incident.category} />
          <StatusBadge status={incident.status} />
          <PriorityBadge priority={incident.priority} />
          {incident.is_duplicate && (
            <span className="inline-flex items-center rounded-full bg-purple-100 px-2.5 py-1 text-xs font-semibold text-purple-700">
              Flagged as possible duplicate ({Math.round((incident.duplicate_confidence || 0) * 100)}% confidence)
            </span>
          )}
        </div>

        <h1 className="mt-4 font-display text-xl font-semibold text-ops-950">{incident.description}</h1>

        <dl className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-400">Reported</dt>
            <dd className="mt-0.5 font-medium text-ops-900">{formatDateTime(incident.created_at)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Last updated</dt>
            <dd className="mt-0.5 font-medium text-ops-900">{formatDateTime(incident.updated_at)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Location</dt>
            <dd className="mt-0.5 font-medium text-ops-900">{incident.location_name || '—'}</dd>
          </div>
        </dl>

        <div className="mt-5">
          <IncidentMapView incidents={[incident]} height="260px" />
        </div>

        {canUpdateStatus && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="text-sm font-semibold text-ops-900">Update status</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  disabled={updating || incident.status === s}
                  onClick={() => handleStatusChange(s)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed ${
                    incident.status === s
                      ? 'border-ops-800 bg-ops-800 text-white'
                      : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {s.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
