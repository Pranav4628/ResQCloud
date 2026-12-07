import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { reportIncident, predictPriority } from '../services/incidentService'
import { LocationPickerMap, requestBrowserLocation } from '../components/MapView'
import { Button, Spinner } from '../components/Badges'
import { VoiceInputButton } from '../components/VoiceInputButton'
import { CATEGORIES } from '../utils/constants'
import { useOnlineStatus } from '../hooks/useOnlineStatus'

// How many times to auto-retry a failed geolocation before giving up
const MAX_RETRIES = 3
// Delay between automatic retries (ms)
const RETRY_DELAY_MS = 2000

let debounceTimer = null

export default function ReportIncident() {
  const navigate = useNavigate()
  const { isOnline } = useOnlineStatus()

  const [form, setForm] = useState({ category: '', description: '', location_name: '' })
  const [position, setPosition] = useState(null)
  const [aiPreview, setAiPreview] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  // ── Location state ──────────────────────────────────────────────────────────
  // 'loading' | 'success' | 'retrying' | 'error' | 'manual'
  const [locationStatus, setLocationStatus] = useState('loading')
  const [locationError, setLocationError] = useState(null)
  const [retryCount, setRetryCount] = useState(0)
  // Ref so the recursive retry callback always reads the latest count
  const retryCountRef = useRef(0)

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  // ── Voice transcript handler ────────────────────────────────────────────────
  // Appends voice-transcribed text to the description field. If the field
  // already has text, a space is inserted before the new text so words
  // don't run together.
  const handleVoiceTranscript = useCallback((text) => {
    setForm((prev) => ({
      ...prev,
      description: prev.description
        ? prev.description + ' ' + text
        : text,
    }))
  }, [])

  // ── Geolocation logic ───────────────────────────────────────────────────────
  const fetchLocation = useCallback(async (currentRetry = 0) => {
    setLocationStatus(currentRetry === 0 ? 'loading' : 'retrying')
    setLocationError(null)

    // Shorter timeout offline — if device has no GPS chip, waiting longer is pointless.
    // Devices with GPS (smartphones) can retry manually if needed.
    const timeout = isOnline ? 15000 : 8000

    try {
      const coords = await requestBrowserLocation({
        timeout,
        enableHighAccuracy: true,
        maximumAge: 0,
      })
      setPosition(coords)
      setLocationStatus('success')
      retryCountRef.current = 0
      setRetryCount(0)
    } catch (err) {
      setLocationError(err.message || 'Failed to get location.')

      // Permission denied — retrying is pointless until the user changes settings
      if (err.code === 'PERMISSION_DENIED' || err.code === 'NOT_SUPPORTED') {
        setLocationStatus('manual')
        return
      }

      // Timeout / position unavailable
      // If offline, don't retry (device likely has no GPS chip, especially laptops)
      // If online, auto-retry up to MAX_RETRIES
      if (!isOnline) {
        // Skip retries when offline — fail fast to manual fallback
        setLocationStatus('manual')
      } else if (currentRetry < MAX_RETRIES) {
        const nextRetry = currentRetry + 1
        retryCountRef.current = nextRetry
        setRetryCount(nextRetry)
        setTimeout(() => fetchLocation(nextRetry), RETRY_DELAY_MS)
      } else {
        // Exhausted retries — fall back to manual map selection
        setLocationStatus('manual')
      }
    }
  }, [isOnline])

  // Kick off automatic location fetch on mount
  useEffect(() => {
    fetchLocation(0)
    // We intentionally only run this once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── AI priority preview ─────────────────────────────────────────────────────
  const runAiPreview = useCallback((category, description) => {
    if (!isOnline || !category || description.length < 8) {
      setAiPreview(null)
      return
    }
    clearTimeout(debounceTimer)
    debounceTimer = setTimeout(async () => {
      setAiLoading(true)
      try {
        const res = await predictPriority(category, description)
        setAiPreview(res)
      } catch {
        setAiPreview(null)
      } finally {
        setAiLoading(false)
      }
    }, 600)
  }, [isOnline])

  useEffect(() => {
    runAiPreview(form.category, form.description)
  }, [form.category, form.description, runAiPreview])

  // ── Form submission ─────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!position) {
      if (locationStatus === 'loading' || locationStatus === 'retrying') {
        setError('Please wait — we are still detecting your location.')
      } else if (locationStatus === 'manual') {
        setError('Please click on the map below to mark the emergency location.')
      } else {
        setError('Location is required. Click "Try again" above or mark manually on the map.')
      }
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        category: form.category,
        description: form.description,
        latitude: position[0],
        longitude: position[1],
        location_name: form.location_name || null,
      }
      const res = await reportIncident(payload)
      setResult(res)
      setTimeout(() => navigate('/citizen'), 2200)
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong while submitting your report.')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Success screen ──────────────────────────────────────────────────────────
  if (result) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8">
          <p className="text-3xl">✅</p>
          <h2 className="mt-3 font-display text-xl font-semibold text-emerald-900">
            {result.mode === 'online' ? 'Report submitted' : 'Report saved offline'}
          </h2>
          <p className="mt-2 text-sm text-emerald-800">
            {result.mode === 'online'
              ? `Your report has been received. AI-predicted priority: ${result.data.priority}.`
              : "You're offline right now. Your report is saved on this device and will be sent automatically the moment you're back online."}
          </p>
          <p className="mt-4 text-xs text-emerald-700">Redirecting to your reports…</p>
        </div>
      </div>
    )
  }

  // ── Main form ───────────────────────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ops-950">Report an Emergency</h1>
      <p className="mt-1 text-sm text-slate-500">
        {isOnline
          ? 'Your report will be sent immediately and reviewed for priority automatically.'
          : "You're offline — your report will be saved on this device and sent automatically once you're back online."}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6">

        {/* ── Category ── */}
        <div>
          <label className="block text-sm font-medium text-ops-900">Emergency category</label>
          <select
            required
            value={form.category}
            onChange={update('category')}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700"
          >
            <option value="">Select a category…</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* ── Description ── */}
        <div>
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-ops-900">Describe what's happening</label>
            <VoiceInputButton
              onTranscript={handleVoiceTranscript}
              isDisabled={submitting}
            />
          </div>
          <textarea
            required
            minLength={5}
            rows={4}
            value={form.description}
            onChange={update('description')}
            placeholder="Type here, or use Voice Input above to speak your description…"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700"
          />
          {aiLoading && <p className="mt-1 text-xs text-slate-400">Analysing description…</p>}
          {aiPreview && !aiLoading && (
            <div className="mt-2 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
              <span className="font-semibold text-ops-900">AI priority preview:</span>
              <span className="font-semibold">{aiPreview.priority}</span>
              <span className="text-slate-400">({Math.round(aiPreview.confidence * 100)}% confidence)</span>
            </div>
          )}
        </div>

        {/* ── Location name ── */}
        <div>
          <label className="block text-sm font-medium text-ops-900">Location name <span className="text-slate-400 font-normal">(optional)</span></label>
          <input
            value={form.location_name}
            onChange={update('location_name')}
            placeholder="e.g. Near Sinhagad Road bus stop"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700"
          />
        </div>

        {/* ── Location status banner ── */}
        <div>
          <label className="block text-sm font-medium text-ops-900">Your location</label>

          {/* Loading */}
          {locationStatus === 'loading' && (
            <div className="mt-2 flex items-start gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3">
              <Spinner size="h-5 w-5 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-sky-900">Detecting your location…</p>
                <p className="mt-0.5 text-xs text-sky-600">
                  {isOnline
                    ? 'This usually takes a few seconds.'
                    : 'Attempting GPS-only positioning (this only works on devices with GPS chips like smartphones).'}
                </p>
              </div>
            </div>
          )}

          {/* Retrying */}
          {locationStatus === 'retrying' && (
            <div className="mt-2 flex items-start gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3">
              <Spinner size="h-5 w-5 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-sky-900">Retrying… (attempt {retryCount} of {MAX_RETRIES})</p>
                <p className="mt-0.5 text-xs text-sky-600">
                  {locationError}
                </p>
              </div>
            </div>
          )}

          {/* Success */}
          {locationStatus === 'success' && position && (
            <div className="mt-2 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
              <span className="text-lg text-emerald-600">✓</span>
              <div>
                <p className="text-sm font-medium text-emerald-900">Location detected automatically</p>
                <p className="mt-0.5 text-xs text-emerald-700">
                  {position[0].toFixed(5)}, {position[1].toFixed(5)} — adjust the pin below if needed.
                </p>
              </div>
            </div>
          )}

          {/* Manual fallback banner */}
          {locationStatus === 'manual' && (
            <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm font-medium text-amber-900">Automatic location unavailable</p>
              <p className="mt-0.5 text-xs text-amber-700">
                {isOnline 
                  ? (locationError || 'Please click on the map below to mark the emergency location.')
                  : 'Your device cannot determine location while offline (most laptops lack GPS chips). Please click on the map below to mark the emergency location manually.'}
              </p>
              <button
                type="button"
                onClick={() => fetchLocation(0)}
                className="mt-2 text-sm font-semibold text-amber-700 underline hover:text-amber-900"
              >
                Try detecting automatically again
              </button>
            </div>
          )}
        </div>

        {/* ── Map (shown once status is determined) ── */}
        {(locationStatus === 'success' || locationStatus === 'manual') && (
          <div>
            <p className="text-xs text-slate-500 mb-2">
              {locationStatus === 'success'
                ? 'Your detected location is marked below. Click anywhere on the map to adjust it.'
                : 'Click on the map to mark exactly where help is needed.'}
            </p>
            <LocationPickerMap value={position} onChange={setPosition} />
            {position && (
              <p className="mt-1 text-xs text-slate-500">
                Pinned: {position[0].toFixed(5)}, {position[1].toFixed(5)}
              </p>
            )}
          </div>
        )}

        {/* ── Error ── */}
        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        {/* ── Submit ── */}
        <Button
          type="submit"
          disabled={submitting || locationStatus === 'loading' || locationStatus === 'retrying'}
          className="w-full"
        >
          {submitting
            ? 'Submitting…'
            : (locationStatus === 'loading' || locationStatus === 'retrying')
              ? 'Waiting for location…'
              : isOnline
                ? 'Submit Report'
                : 'Save Report Offline'}
        </Button>

        {/* Allow skipping location wait in extreme cases */}
        {(locationStatus === 'loading' || locationStatus === 'retrying') && (
          <button
            type="button"
            onClick={() => setLocationStatus('manual')}
            className="w-full text-center text-xs text-slate-400 hover:text-slate-600 underline"
          >
            {isOnline 
              ? 'Skip automatic detection and select location manually'
              : 'Skip GPS attempt and select location manually (recommended for laptops)'}
          </button>
        )}

      </form>
    </div>
  )
}
