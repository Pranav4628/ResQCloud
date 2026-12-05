import React, { useEffect, useState } from 'react'
import { fetchDashboardStats, generateReport } from '../services/adminService'
import { fetchAllIncidents } from '../services/incidentService'
import { Spinner, Button } from '../components/Badges'
import { IncidentMapView } from '../components/MapView'

function StatCard({ label, value, accent }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 font-display text-2xl font-semibold ${accent || 'text-ops-950'}`}>{value}</p>
    </div>
  )
}

function BreakdownBar({ title, data, colorMap }) {
  const entries = Object.entries(data || {})
  const total = entries.reduce((sum, [, v]) => sum + v, 0) || 1
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-sm font-semibold text-ops-900">{title}</p>
      <div className="mt-3 space-y-2">
        {entries.map(([key, value]) => (
          <div key={key}>
            <div className="flex justify-between text-xs text-slate-500">
              <span>{key}</span><span>{value}</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${colorMap?.[key] || 'bg-ops-700'}`}
                style={{ width: `${(value / total) * 100}%` }}
              />
            </div>
          </div>
        ))}
        {entries.length === 0 && <p className="text-xs text-slate-400">No data yet</p>}
      </div>
    </div>
  )
}

const PRIORITY_BAR_COLORS = { LOW: 'bg-signal-low', MEDIUM: 'bg-signal-medium', HIGH: 'bg-signal-high', CRITICAL: 'bg-signal-critical' }

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [incidents, setIncidents] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [reportMsg, setReportMsg] = useState('')

  const load = async () => {
    setLoading(true)
    const [s, i] = await Promise.all([fetchDashboardStats(), fetchAllIncidents()])
    setStats(s)
    setIncidents(i)
    setLoading(false)
  }

  useEffect(() => {
    load()
    const interval = setInterval(load, 10000)
    return () => clearInterval(interval)
  }, [])

  const handleGenerateReport = async () => {
    setGenerating(true)
    setReportMsg('')
    try {
      await generateReport()
      setReportMsg('Report generated and saved to Reports history.')
    } finally {
      setGenerating(false)
    }
  }

  if (loading || !stats) return <div className="flex justify-center py-20"><Spinner /></div>

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ops-950">Disaster Response Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Real-time overview across all incidents and users.</p>
        </div>
        <Button onClick={handleGenerateReport} disabled={generating}>
          {generating ? 'Generating…' : 'Generate Report'}
        </Button>
      </div>
      {reportMsg && <p className="mt-2 text-sm text-emerald-700">{reportMsg}</p>}

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Total Incidents" value={stats.total_incidents} />
        <StatCard label="Total Users" value={stats.total_users} />
        <StatCard label="Responders" value={stats.total_responders} />
        <StatCard label="Duplicates Flagged" value={stats.duplicates_flagged} accent="text-purple-700" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <BreakdownBar title="By Status" data={stats.status_breakdown} />
        <BreakdownBar title="By Category" data={stats.category_breakdown} />
        <BreakdownBar title="By AI Priority" data={stats.priority_breakdown} colorMap={PRIORITY_BAR_COLORS} />
      </div>

      <div className="mt-6">
        <p className="mb-2 text-sm font-semibold text-ops-900">Live incident map</p>
        <IncidentMapView incidents={incidents} height="380px" />
      </div>
    </div>
  )
}
