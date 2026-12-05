import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchMyIncidents } from '../services/incidentService'
import { getPendingIncidents } from '../services/offlineDb'
import IncidentCard from '../components/IncidentCard'
import { EmptyState, Spinner, Button } from '../components/Badges'
import { useAuth } from '../hooks/useAuth'

export default function CitizenDashboard() {
  const { user } = useAuth()
  const [incidents, setIncidents] = useState([])
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const [serverIncidents, pendingLocal] = await Promise.all([
      fetchMyIncidents(),
      getPendingIncidents(),
    ])
    setIncidents(serverIncidents)
    setPending(pendingLocal)
    setLoading(false)
  }

  useEffect(() => {
    load()
    const interval = setInterval(load, 8000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ops-950">Welcome, {user?.name?.split(' ')[0]}</h1>
          <p className="mt-1 text-sm text-slate-500">Track the status of your emergency reports.</p>
        </div>
        <Link to="/citizen/report">
          <Button>+ Report Emergency</Button>
        </Link>
      </div>

      {pending.length > 0 && (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-800">{pending.length} report(s) saved offline, waiting to sync</p>
          <div className="mt-3 space-y-2">
            {pending.map((p) => (
              <div key={p.client_uuid} className="rounded-lg bg-white px-3 py-2 text-sm text-ops-900">
                <span className="font-medium">{p.category}</span> — {p.description.slice(0, 60)}...
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6">
        {loading ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : incidents.length === 0 ? (
          <EmptyState
            title="No reports yet"
            description="When you report an emergency, it will show up here so you can track its status."
            action={<Link to="/citizen/report"><Button>Report your first emergency</Button></Link>}
          />
        ) : (
          <div className="space-y-3">
            {incidents.map((incident) => (
              <IncidentCard key={incident.incident_id} incident={incident} linkTo={`/citizen/incident/${incident.incident_id}`} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
