import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Button } from '../components/Badges'

const ROLE_HOME = { CITIZEN: '/citizen', RESPONDER: '/responder', ADMIN: '/admin' }

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@resqcloud.com', password: 'Admin@123' },
  { role: 'Responder', email: 'responder1@resqcloud.com', password: 'Responder@123' },
  { role: 'Citizen', email: 'citizen1@resqcloud.com', password: 'Citizen@123' },
]

export default function Login() {
  const { login, loading } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const user = await login(email, password)
      navigate(ROLE_HOME[user.role] || '/')
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed. Check your credentials.')
    }
  }

  const fillDemo = (acc) => {
    setEmail(acc.email)
    setPassword(acc.password)
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-ops-950 px-4 py-12">
      <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-2xl bg-white shadow-2xl md:grid-cols-2">
        <div className="hidden flex-col justify-between bg-gradient-to-br from-ops-900 to-ops-700 p-10 text-white md:flex">
          <div>
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 font-display text-lg font-bold">R</span>
            <h1 className="mt-6 font-display text-3xl font-semibold leading-tight">Coordination doesn't stop when the network does.</h1>
            <p className="mt-4 text-sm text-slate-300">
              ResQCloud keeps citizens, responders and control rooms connected during floods,
              earthquakes, cyclones and fires — online or off.
            </p>
          </div>
          <div className="space-y-2 text-xs text-slate-400">
            <p>Offline-first reporting · AI priority triage · Duplicate detection</p>
          </div>
        </div>
        <div className="p-8 sm:p-10">
          <h2 className="font-display text-2xl font-semibold text-ops-950">Log in</h2>
          <p className="mt-1 text-sm text-slate-500">Access your ResQCloud dashboard</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-ops-900">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ops-900">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700"
                placeholder="••••••••"
              />
            </div>
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Logging in…' : 'Log in'}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-slate-500">
            Don't have an account? <Link to="/register" className="font-medium text-ops-800 hover:underline">Register</Link>
          </p>

          <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Demo accounts</p>
            <div className="mt-2 space-y-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  onClick={() => fillDemo(acc)}
                  className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs hover:bg-white"
                  type="button"
                >
                  <span className="font-medium text-ops-900">{acc.role}</span>
                  <span className="text-slate-500">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
