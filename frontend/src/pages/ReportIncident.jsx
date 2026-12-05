import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { reportIncident, predictPriority } from '../services/incidentService'
import { LocationPickerMap, requestBrowserLocation } from '../components/MapView'
import { Button } from '../components/Badges'
import { CATEGORIES } from '../utils/constants'
import { useOnlineStatus } from '../hooks/useOnlineStatus'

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

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  useEffect(() => {
    requestBrowserLocation().then(setPosition).catch(() => {})
  }, [])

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

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!position) {
      setError('Please select the emergency location on the map (or allow browser location access).')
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

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ops-950">Report an Emergency</h1>
      <p className="mt-1 text-sm text-slate-500">
        {isOnline
          ? 'Your report will be sent immediately and reviewed for priority automatically.'
          : "You're offline — your report will be saved on this device and sent automatically once you're back online."}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
        <div>
          <label className="block text-sm font-medium text-ops-900">Emergency category</label>
          <select required value={form.category} onChange={update('category')}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700">
            <option value="">Select a category…</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-ops-900">Describe what's happening</label>
          <textarea
            required
            minLength={5}
            rows={4}
            value={form.description}
            onChange={update('description')}
            placeholder="e.g. Water is rising fast near the market, several shops flooded, elderly residents need help evacuating"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700"
          />
          {aiLoading && <p className="mt-1 text-xs text-slate-400">Analyzing description…</p>}
          {aiPreview && !aiLoading && (
            <div className="mt-2 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
              <span className="font-semibold text-ops-900">AI priority preview:</span>
              <span className="font-semibold">{aiPreview.priority}</span>
              <span className="text-slate-400">({Math.round(aiPreview.confidence * 100)}% confidence)</span>
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-ops-900">Location name (optional)</label>
          <input value={form.location_name} onChange={update('location_name')} placeholder="e.g. Near Sinhagad Road bus stop"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700" />
        </div>

        <div>
          <label className="block text-sm font-medium text-ops-900">Pinpoint location on map</label>
          <p className="mt-0.5 text-xs text-slate-400">Click on the map to mark exactly where help is needed.</p>
          <div className="mt-2">
            <LocationPickerMap value={position} onChange={setPosition} />
          </div>
          {position && (
            <p className="mt-1 text-xs text-slate-500">Selected: {position[0].toFixed(5)}, {position[1].toFixed(5)}</p>
          )}
        </div>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Submitting…' : isOnline ? 'Submit Report' : 'Save Report Offline'}
        </Button>
      </form>
    </div>
  )
}
