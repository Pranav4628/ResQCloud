import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const ROLE_HOME = { CITIZEN: '/citizen', RESPONDER: '/responder', ADMIN: '/admin' }

const FEATURES = [
  { icon: '📡', title: 'Offline-first reporting', desc: 'Citizens can report emergencies even with zero connectivity — reports queue locally and sync automatically once online.' },
  { icon: '🧠', title: 'AI priority triage', desc: 'A trained text-classification model predicts LOW / MEDIUM / HIGH / CRITICAL priority the moment a report comes in.' },
  { icon: '🔁', title: 'Duplicate detection', desc: 'Text similarity and location proximity flag likely duplicate reports so responders aren\u2019t sent to the same site twice.' },
  { icon: '🗺️', title: 'Live incident mapping', desc: 'OpenStreetMap + Leaflet shows every open incident geographically for faster coordination.' },
  { icon: '🌐', title: 'Edge server fallback', desc: 'A local FastAPI + SQLite Edge node keeps entire relief camps operational even without any internet at all.' },
  { icon: '📊', title: 'Admin command center', desc: 'Assign responders, monitor sync health, and generate incident reports from one dashboard.' },
]

export default function Landing() {
  const { user } = useAuth()

  return (
    <div className="bg-white">
      <section className="bg-ops-950 px-4 py-20 text-white sm:px-6">
        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-slate-300">
            Offline-First Cloud-Edge Platform
          </span>
          <h1 className="mt-6 font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Disaster response that keeps working when the network doesn't.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-slate-300">
            ResQCloud connects citizens, emergency responders and control-room administrators
            during floods, fires, earthquakes and cyclones — with AI-powered triage and
            automatic offline synchronization.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            {user ? (
              <Link to={ROLE_HOME[user.role] || '/'} className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-ops-950 hover:bg-slate-100">
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-ops-950 hover:bg-slate-100">
                  Log in
                </Link>
                <Link to="/register" className="rounded-lg border border-white/30 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
                  Create an account
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-slate-200 p-5">
              <span className="text-2xl">{f.icon}</span>
              <h3 className="mt-3 font-display text-base font-semibold text-ops-950">{f.title}</h3>
              <p className="mt-1.5 text-sm text-slate-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-slate-100 bg-slate-50 px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="font-display text-2xl font-semibold text-ops-950">How the architecture works</h2>
          <div className="mt-8 grid grid-cols-1 gap-4 text-left sm:grid-cols-3">
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">Normal mode</p>
              <p className="mt-2 text-sm text-slate-600">Citizen → Web App → Cloud API → PostgreSQL → Admin Dashboard</p>
            </div>
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-600">Offline mode</p>
              <p className="mt-2 text-sm text-slate-600">Citizen → Offline Web App / Edge Server → Local Storage (IndexedDB / SQLite)</p>
            </div>
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-sky-600">When internet returns</p>
              <p className="mt-2 text-sm text-slate-600">Local Data → Sync Engine → Cloud API → Cloud DB → Admin Dashboard</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
