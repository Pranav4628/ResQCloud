/**
 * ResponderSuggestionPanel
 *
 * Displays AI-ranked responder suggestions for a single incident.
 * Rendered inside the ManageIncidents page when admin clicks
 * "View AI Suggestions" on an incident row.
 *
 * Props:
 *   incident        – incident object (needs incident_id, location_name)
 *   onAssign(id)    – called with responderId when admin clicks "Assign"
 *   onClose()       – called when admin dismisses the panel
 */
import React, { useEffect, useState } from 'react'
import { Spinner } from './Badges'
import { fetchSuggestedResponders } from '../services/adminService'

// Match badges — visual indicators for why the responder was suggested
const MATCH_CONFIG = {
  CITY_MATCH: {
    icon: '🎯',
    label: 'City Match',
    cls: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    description: 'Primary operating city matches incident location',
  },
  PROXIMITY_MATCH: {
    icon: '📍',
    label: 'Nearby',
    cls: 'bg-sky-100 text-sky-800 border border-sky-200',
    description: 'Current location is close to the incident',
  },
  AVAILABLE: {
    icon: '✓',
    label: 'Available',
    cls: 'bg-slate-100 text-slate-700 border border-slate-200',
    description: 'Responder is in the system',
  },
}

export default function ResponderSuggestionPanel({ incident, onAssign, onClose }) {
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [assigningId, setAssigningId] = useState(null)

  useEffect(() => {
    setLoading(true)
    fetchSuggestedResponders(incident.incident_id)
      .then(setSuggestions)
      .catch(() => setError('Failed to load suggestions. Please try again.'))
      .finally(() => setLoading(false))
  }, [incident.incident_id])

  const handleAssign = async (responderId) => {
    setAssigningId(responderId)
    try {
      await onAssign(incident.incident_id, responderId)
      onClose()
    } finally {
      setAssigningId(null)
    }
  }

  // Separate suggestions into groups for display
  const cityMatches = suggestions.filter((s) => s.match_reason === 'CITY_MATCH')
  const proximityMatches = suggestions.filter((s) => s.match_reason === 'PROXIMITY_MATCH')
  const available = suggestions.filter((s) => s.match_reason === 'AVAILABLE')

  return (
    // Overlay backdrop
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8">
      <div className="relative w-full max-w-xl rounded-2xl bg-white shadow-2xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-ops-950">
              AI Suggested Responders
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
              Incident: {incident.location_name || incident.incident_id}
            </p>
          </div>
          <button
            onClick={onClose}
            className="ml-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-2 border-b border-slate-100 bg-slate-50 px-6 py-2.5">
          {Object.entries(MATCH_CONFIG).map(([key, cfg]) => (
            <span
              key={key}
              title={cfg.description}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${cfg.cls}`}
            >
              {cfg.icon} {cfg.label}
            </span>
          ))}
          <span className="text-xs text-slate-400 self-center ml-1">
            — hover badges for details
          </span>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-4 space-y-4 flex-1">
          {loading && (
            <div className="flex justify-center py-10"><Spinner /></div>
          )}

          {!loading && error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}

          {!loading && !error && suggestions.length === 0 && (
            <div className="py-10 text-center text-sm text-slate-500">
              <p className="text-2xl mb-2">🔍</p>
              <p>No responders are registered yet.</p>
              <p className="mt-1 text-xs">Create responder accounts to see AI suggestions here.</p>
            </div>
          )}

          {!loading && !error && suggestions.length > 0 && (
            <>
              {/* City Matches */}
              {cityMatches.length > 0 && (
                <SuggestionGroup
                  title="City Matches"
                  subtitle="Operating city matches incident location"
                  items={cityMatches}
                  onAssign={handleAssign}
                  assigningId={assigningId}
                />
              )}

              {/* Proximity Matches */}
              {proximityMatches.length > 0 && (
                <SuggestionGroup
                  title="Nearby Responders"
                  subtitle="Currently within 50 km of the incident"
                  items={proximityMatches}
                  onAssign={handleAssign}
                  assigningId={assigningId}
                />
              )}

              {/* Available (no location match) */}
              {available.length > 0 && (
                <SuggestionGroup
                  title="Other Available Responders"
                  subtitle="No location match, but available for assignment"
                  items={available}
                  onAssign={handleAssign}
                  assigningId={assigningId}
                />
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 px-6 py-3 text-xs text-slate-400">
          AI ranking is based on primary operating city and current GPS location.
          You can override and assign any responder manually.
        </div>
      </div>
    </div>
  )
}

/** Renders a titled group of suggestion cards. */
function SuggestionGroup({ title, subtitle, items, onAssign, assigningId }) {
  return (
    <div>
      <div className="mb-2">
        <h3 className="text-sm font-semibold text-ops-900">{title}</h3>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
      <div className="space-y-2">
        {items.map((s) => (
          <ResponderCard
            key={s.user_id}
            suggestion={s}
            onAssign={onAssign}
            isAssigning={assigningId === s.user_id}
          />
        ))}
      </div>
    </div>
  )
}

/** Single responder card within a suggestion group. */
function ResponderCard({ suggestion: s, onAssign, isAssigning }) {
  const cfg = MATCH_CONFIG[s.match_reason]

  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 hover:bg-slate-50 transition">
      <div className="min-w-0 flex-1">
        {/* Name + badge row */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-sm text-ops-950">{s.name}</span>
          <span
            title={cfg.description}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${cfg.cls}`}
          >
            {cfg.icon}{' '}
            {s.match_reason === 'PROXIMITY_MATCH' && s.distance_km != null
              ? `${s.distance_km} km away`
              : cfg.label}
          </span>
        </div>

        {/* Contact + location info */}
        <p className="mt-0.5 text-xs text-slate-500 truncate">{s.email}</p>
        <p className="text-xs text-slate-500">📞 {s.phone}</p>

        {(s.primary_operating_state || s.primary_operating_city) && (
          <p className="mt-1 text-xs text-slate-400">
            🗺️{' '}
            {[s.primary_operating_city, s.primary_operating_state]
              .filter(Boolean)
              .join(', ')}
          </p>
        )}

        {s.location_updated_at && (
          <p className="text-xs text-slate-400">
            📍 Location last updated:{' '}
            {new Intl.DateTimeFormat('en-IN', {
              day: '2-digit', month: 'short', year: 'numeric',
              hour: '2-digit', minute: '2-digit',
              timeZone: 'Asia/Kolkata',
            }).format(new Date(s.location_updated_at))}{' '}
            IST
          </p>
        )}
      </div>

      {/* Assign button */}
      <button
        onClick={() => onAssign(s.user_id)}
        disabled={isAssigning}
        className="shrink-0 rounded-lg bg-ops-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-ops-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        {isAssigning ? 'Assigning…' : 'Assign'}
      </button>
    </div>
  )
}
