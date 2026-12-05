import React, { useEffect, useState } from 'react'
import { fetchAllIncidents } from '../services/incidentService'
import { fetchMyAssignments, updateAssignmentStatus } from '../services/adminService'
import IncidentCard from '../components/IncidentCard'
import { EmptyState, Spinner } from '../components/Badges'
import { IncidentMapView } from '../components/MapView'
import { useAuth } from '../hooks/useAuth'

export default function ResponderDashboard() {
  const { user } = useAuth()
  const [incidents, setIncidents] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const data = await fetchAllIncidents()
    setIncidents(data)
    setLoading(false)
  }

  useEffect(() => {
    load()
    const interval = setInterval(load, 10000)
    return () => clearInterval(interval)
  }, [])

  const active = incidents.filter((i) => !['RESOLVED', 'CLOSED'].includes(i.status))
  const completed = incidents.filter((i) => ['RESOLVED', 'CLOSED'].includes(i.status))

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ops-950">Welcome, {user?.name?.split(' ')[0]}</h1>
      <p className="mt-1 text-sm text-slate-500">Incidents assigned to you.</p>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : incidents.length === 0 ? (
        <EmptyState title="No incidents assigned yet" description="When an administrator assigns you to an incident, it will appear here." />
      ) : (
        <>
          <div className="mt-6">
            <IncidentMapView incidents={active} height="280px" />
          </div>

          <div className="mt-8">
            <h2 className="font-display text-lg font-semibold text-ops-950">Active ({active.length})</h2>
            <div className="mt-3 space-y-3">
              {active.map((incident) => (
                <IncidentCard key={incident.incident_id} incident={incident} linkTo={`/responder/incident/${incident.incident_id}`} />
              ))}
            </div>
          </div>

          {completed.length > 0 && (
            <div className="mt-8">
              <h2 className="font-display text-lg font-semibold text-ops-950">Completed ({completed.length})</h2>
              <div className="mt-3 space-y-3">
                {completed.map((incident) => (
                  <IncidentCard key={incident.incident_id} incident={incident} linkTo={`/responder/incident/${incident.incident_id}`} />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
