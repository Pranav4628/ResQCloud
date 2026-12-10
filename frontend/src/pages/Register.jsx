import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Button, Spinner } from '../components/Badges'
import { fetchStates, fetchCitiesForState, captureCurrentLocation } from '../services/locationService'

export default function Register() {
  const { register, loading } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'CITIZEN',
    primary_operating_state: '',
    primary_operating_city: '',
    current_latitude: null,
    current_longitude: null,
  })

  // States & cities dropdown data
  const [states, setStates] = useState([])
  const [cities, setCities] = useState([])
  const [statesLoading, setStatesLoading] = useState(false)
  const [citiesLoading, setCitiesLoading] = useState(false)

  // "Other" free-text toggle
  const [customState, setCustomState] = useState(false)
  const [customCity, setCustomCity] = useState(false)

  // Location capture state
  const [locationStatus, setLocationStatus] = useState('idle')
  // 'idle' | 'loading' | 'success' | 'error' | 'skipped'
  const [locationError, setLocationError] = useState('')

  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const isResponder = form.role === 'RESPONDER'

  // ── Load states on mount ──────────────────────────────────────────────────
  useEffect(() => {
    setStatesLoading(true)
    fetchStates()
      .then(setStates)
      .catch(() => setStates([]))
      .finally(() => setStatesLoading(false))
  }, [])

  // ── Load cities when state changes ───────────────────────────────────────
  useEffect(() => {
    if (!form.primary_operating_state || customState) {
      setCities([])
      return
    }
    setCitiesLoading(true)
    fetchCitiesForState(form.primary_operating_state)
      .then(setCities)
      .catch(() => setCities([]))
      .finally(() => setCitiesLoading(false))
  }, [form.primary_operating_state, customState])

  // ── Clear responder fields when role switches ─────────────────────────────
  useEffect(() => {
    if (!isResponder) {
      setForm((f) => ({
        ...f,
        primary_operating_state: '',
        primary_operating_city: '',
        current_latitude: null,
        current_longitude: null,
      }))
      setCities([])
      setCustomState(false)
      setCustomCity(false)
      setLocationStatus('idle')
      setLocationError('')
    }
  }, [form.role])

  const update = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }))

  // ── Handle state selection ────────────────────────────────────────────────
  const handleStateChange = (e) => {
    const val = e.target.value
    if (val === '__OTHER__') {
      setCustomState(true)
      setForm((f) => ({ ...f, primary_operating_state: '', primary_operating_city: '' }))
      setCities([])
      setCustomCity(false)
    } else {
      setCustomState(false)
      setCustomCity(false)
      setForm((f) => ({ ...f, primary_operating_state: val, primary_operating_city: '' }))
    }
  }

  // ── Handle city selection ─────────────────────────────────────────────────
  const handleCityChange = (e) => {
    const val = e.target.value
    if (val === '__OTHER__') {
      setCustomCity(true)
      setForm((f) => ({ ...f, primary_operating_city: '' }))
    } else {
      setCustomCity(false)
      setForm((f) => ({ ...f, primary_operating_city: val }))
    }
  }

  // ── Capture responder's current location ─────────────────────────────────
  const handleCaptureLocation = async () => {
    setLocationStatus('loading')
    setLocationError('')
    try {
      const { latitude, longitude } = await captureCurrentLocation()
      setForm((f) => ({ ...f, current_latitude: latitude, current_longitude: longitude }))
      setLocationStatus('success')
    } catch (err) {
      setLocationError(err.message)
      setLocationStatus('error')
    }
  }

  const handleSkipLocation = () => {
    setLocationStatus('skipped')
    setForm((f) => ({ ...f, current_latitude: null, current_longitude: null }))
  }

  // ── Form submission ───────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const payload = { ...form }
    // Remove null-valued location fields so the backend doesn't get confused
    if (payload.current_latitude === null) {
      delete payload.current_latitude
      delete payload.current_longitude
    }

    try {
      await register(payload)
      setSuccess(true)
      setTimeout(() => navigate('/login'), 1400)
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed.')
    }
  }

  // ── Success screen ────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl bg-emerald-50 p-8 text-center shadow-lg">
          <p className="text-3xl">✅</p>
          <h2 className="mt-3 font-display text-xl font-semibold text-emerald-900">Account created!</h2>
          <p className="mt-1 text-sm text-emerald-700">Redirecting to login…</p>
        </div>
      </div>
    )
  }

  // ── Shared input class ────────────────────────────────────────────────────
  const inputCls =
    'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700'

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h2 className="font-display text-2xl font-semibold text-ops-950">Create an account</h2>
        <p className="mt-1 text-sm text-slate-500">Join ResQCloud to report or respond to emergencies</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">

          {/* ── Full name ── */}
          <div>
            <label className="block text-sm font-medium text-ops-900">
              Full name <Required />
            </label>
            <input required value={form.name} onChange={update('name')} className={inputCls} />
          </div>

          {/* ── Email ── */}
          <div>
            <label className="block text-sm font-medium text-ops-900">
              Email <Required />
            </label>
            <input type="email" required value={form.email} onChange={update('email')} className={inputCls} />
          </div>

          {/* ── Phone (mandatory) ── */}
          <div>
            <label className="block text-sm font-medium text-ops-900">
              Phone number <Required />
            </label>
            <input
              required
              type="tel"
              minLength={7}
              maxLength={20}
              value={form.phone}
              onChange={update('phone')}
              placeholder="+91 98765 43210"
              className={inputCls}
            />
            <p className="mt-1 text-xs text-slate-400">
              Required for emergency coordination across all roles.
            </p>
          </div>

          {/* ── Password ── */}
          <div>
            <label className="block text-sm font-medium text-ops-900">
              Password <Required />
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={update('password')}
              className={inputCls}
            />
          </div>

          {/* ── Role ── */}
          <div>
            <label className="block text-sm font-medium text-ops-900">Register as <Required /></label>
            <select value={form.role} onChange={update('role')} className={inputCls}>
              <option value="CITIZEN">Citizen</option>
              <option value="RESPONDER">Emergency Responder</option>
            </select>
            <p className="mt-1 text-xs text-slate-400">
              Administrator accounts are created by existing admins.
            </p>
          </div>

          {/* ── Responder-only fields ── */}
          {isResponder && (
            <div className="rounded-xl border border-ops-200 bg-ops-50/40 p-4 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ops-700">
                Responder Location Details
              </p>

              {/* Primary Operating State */}
              <div>
                <label className="block text-sm font-medium text-ops-900">
                  Primary Operating State <Required />
                </label>
                {!customState ? (
                  <select
                    required
                    value={form.primary_operating_state}
                    onChange={handleStateChange}
                    className={inputCls}
                    disabled={statesLoading}
                  >
                    <option value="">
                      {statesLoading ? 'Loading states…' : 'Select a state…'}
                    </option>
                    {states.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                    <option value="__OTHER__">Other (type manually)</option>
                  </select>
                ) : (
                  <div className="flex gap-2">
                    <input
                      required
                      value={form.primary_operating_state}
                      onChange={update('primary_operating_state')}
                      placeholder="Type your state name…"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => { setCustomState(false); setForm((f) => ({ ...f, primary_operating_state: '' })) }}
                      className="mt-1 shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50"
                    >
                      ← Back
                    </button>
                  </div>
                )}
              </div>

              {/* Primary Operating City */}
              <div>
                <label className="block text-sm font-medium text-ops-900">
                  Primary Operating City <Required />
                </label>
                {!customCity ? (
                  <select
                    required
                    value={form.primary_operating_city}
                    onChange={handleCityChange}
                    className={inputCls}
                    disabled={!form.primary_operating_state || citiesLoading}
                  >
                    <option value="">
                      {!form.primary_operating_state
                        ? 'Select a state first…'
                        : citiesLoading
                        ? 'Loading cities…'
                        : 'Select a city…'}
                    </option>
                    {cities.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                    {cities.length > 0 && (
                      <option value="__OTHER__">Other (type manually)</option>
                    )}
                  </select>
                ) : (
                  <div className="flex gap-2">
                    <input
                      required
                      value={form.primary_operating_city}
                      onChange={update('primary_operating_city')}
                      placeholder="Type your city name…"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => { setCustomCity(false); setForm((f) => ({ ...f, primary_operating_city: '' })) }}
                      className="mt-1 shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50"
                    >
                      ← Back
                    </button>
                  </div>
                )}
                <p className="mt-1 text-xs text-slate-400">
                  Incidents in this city will be matched to you by the AI suggestion engine.
                </p>
              </div>

              {/* Current Location Capture */}
              <div>
                <label className="block text-sm font-medium text-ops-900">Current Location</label>
                <p className="mt-0.5 text-xs text-slate-500">
                  Sharing your GPS location lets the AI suggest you for incidents that are physically
                  nearby — even outside your primary operating city.
                </p>

                {locationStatus === 'idle' && (
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={handleCaptureLocation}
                      className="flex items-center gap-1.5 rounded-lg border border-ops-700 bg-white px-3 py-1.5 text-xs font-semibold text-ops-800 shadow-sm hover:bg-ops-50 transition"
                    >
                      📍 Get My Current Location
                    </button>
                    <button
                      type="button"
                      onClick={handleSkipLocation}
                      className="rounded-lg px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700"
                    >
                      Skip for now
                    </button>
                  </div>
                )}

                {locationStatus === 'loading' && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                    <Spinner className="h-3 w-3" /> Detecting location…
                  </div>
                )}

                {locationStatus === 'success' && (
                  <div className="mt-2 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700 border border-emerald-200">
                    <span>✓</span>
                    <span>
                      Location captured: {form.current_latitude?.toFixed(4)}°,{' '}
                      {form.current_longitude?.toFixed(4)}°
                    </span>
                    <button
                      type="button"
                      onClick={() => setLocationStatus('idle')}
                      className="ml-auto text-emerald-600 hover:text-emerald-800 underline"
                    >
                      Recapture
                    </button>
                  </div>
                )}

                {locationStatus === 'error' && (
                  <div className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 border border-amber-200">
                    <p>{locationError}</p>
                    <div className="mt-1.5 flex gap-2">
                      <button
                        type="button"
                        onClick={handleCaptureLocation}
                        className="underline font-medium"
                      >
                        Try again
                      </button>
                      <span className="text-amber-400">·</span>
                      <button
                        type="button"
                        onClick={handleSkipLocation}
                        className="underline"
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                )}

                {locationStatus === 'skipped' && (
                  <div className="mt-2 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500 border border-slate-200">
                    <span>Skipped — you can update this from your dashboard later.</span>
                    <button
                      type="button"
                      onClick={() => setLocationStatus('idle')}
                      className="ml-auto underline text-slate-600"
                    >
                      Add now
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Error ── */}
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Creating account…' : 'Create account'}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-ops-800 hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  )
}

/** Small red asterisk to mark required fields. */
function Required() {
  return <span className="ml-0.5 text-red-500" aria-label="required">*</span>
}
