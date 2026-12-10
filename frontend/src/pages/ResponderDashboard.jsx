import React, { useEffect, useState } from 'react'
import { fetchAllIncidents } from '../services/incidentService'
import { fetchMyAssignments, updateAssignmentStatus, updateMyLocation } from '../services/adminService'
import IncidentCard from '../components/IncidentCard'
import { EmptyState, Spinner } from '../components/Badges'
import { IncidentMapView } from '../components/MapView'
import { useAuth } from '../hooks/useAuth'
import { captureCurrentLocation } from '../services/locationService'

export default function ResponderDashboard() {
  const { user } = useAuth()
  const [incidents, setIncidents] = useState([])
  const [loading, setLoading] = useState(true)

  // Location update state
  const [locationStatus, setLocationStatus] = useState('idle')
  // 'idle' | 'loading' | 'success' | 'error'
  const [locationMessage, setLocationMessage] = useState('')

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

  const handleUpdateLocation = async () => {
    setLocationStatus('loading')
    setLocationMessage('')
    try {
      const { latitude, longitude } = await captureCurrentLocation()
      await updateMyLocation(latitude, longitude)
      setLocationStatus('success')
      setLocationMessage(
        `Location updated: ${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°`
      )
      setTimeout(() => setLocationStatus('idle'), 4000)
    } catch (err) {
      setLocationStatus('error')
      setLocationMessage(err.message || 'Failed to update location.')
    }
  }

  const active = incidents.filter((i) => !['RESOLVED', 'CLOSED'].includes(i.status))
  const completed = incidents.filter((i) => ['RESOLVED', 'CLOSED'].includes(i.status))

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ops-950">
            Welcome, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">Incidents assigned to you.</p>

          {/* Operating area info */}
          {(user?.primary_operating_city || user?.primary_operating_state) && (
            <p className="mt-1 text-xs text-slate-400">
              🗺️ Operating area:{' '}
              {[user.primary_operating_city, user.primary_operating_state]
                .filter(Boolean)
                .join(', ')}
            </p>
          )}
        </div>

        {/* Update Location card */}
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm">
          <p className="font-medium text-ops-900 text-xs uppercase tracking-wide mb-2">
            My Current Location
          </p>
          <p className="text-xs text-slate-500 mb-2">
            Keep your location current so the AI can suggest you for nearby incidents.
          </p>

          {locationStatus === 'loading' && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Spinner className="h-3 w-3" /> Detecting…
            </div>
          )}

          {locationStatus === 'success' && (
            <p className="text-xs text-emerald-700 font-medium">✓ {locationMessage}</p>
          )}

          {locationStatus === 'error' && (
            <p className="text-xs text-red-600">{locationMessage}</p>
          )}

          {(locationStatus === 'idle' || locationStatus === 'error') && (
            <button
              onClick={handleUpdateLocation}
              className="mt-1 flex items-center gap-1.5 rounded-lg border border-ops-700 bg-white px-3 py-1.5 text-xs font-semibold text-ops-800 shadow-sm hover:bg-ops-50 transition"
            >
              📍 Update My Location
            </button>
          )}

          {user?.location_updated_at && locationStatus === 'idle' && (
            <p className="mt-1.5 text-xs text-slate-400">
              Last updated:{' '}
              {new Intl.DateTimeFormat('en-IN', {
                day: '2-digit', month: 'short',
                hour: '2-digit', minute: '2-digit',
                timeZone: 'Asia/Kolkata',
              }).format(new Date(user.location_updated_at))}{' '}
              IST
            </p>
          )}
        </div>
      </div>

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
