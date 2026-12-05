import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Button } from '../components/Badges'

export default function Register() {
  const { register, loading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', role: 'CITIZEN' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await register(form)
      setSuccess(true)
      setTimeout(() => navigate('/login'), 1200)
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed.')
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h2 className="font-display text-2xl font-semibold text-ops-950">Create an account</h2>
        <p className="mt-1 text-sm text-slate-500">Join ResQCloud to report or respond to emergencies</p>

        {success ? (
          <div className="mt-6 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            Account created! Redirecting to login…
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-ops-900">Full name</label>
              <input required value={form.name} onChange={update('name')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700" />
            </div>
            <div>
              <label className="block text-sm font-medium text-ops-900">Email</label>
              <input type="email" required value={form.email} onChange={update('email')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700" />
            </div>
            <div>
              <label className="block text-sm font-medium text-ops-900">Phone</label>
              <input value={form.phone} onChange={update('phone')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700" />
            </div>
            <div>
              <label className="block text-sm font-medium text-ops-900">Password</label>
              <input type="password" required minLength={6} value={form.password} onChange={update('password')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700" />
            </div>
            <div>
              <label className="block text-sm font-medium text-ops-900">Register as</label>
              <select value={form.role} onChange={update('role')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-ops-700 focus:outline-none focus:ring-1 focus:ring-ops-700">
                <option value="CITIZEN">Citizen</option>
                <option value="RESPONDER">Emergency Responder</option>
              </select>
              <p className="mt-1 text-xs text-slate-400">Administrator accounts are created by existing admins.</p>
            </div>
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Creating account…' : 'Create account'}
            </Button>
          </form>
        )}

        <p className="mt-4 text-center text-sm text-slate-500">
          Already have an account? <Link to="/login" className="font-medium text-ops-800 hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  )
}
