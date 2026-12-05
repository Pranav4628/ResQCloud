import React, { useEffect, useState } from 'react'
import { fetchSyncStatus, fetchSyncSummary } from '../services/adminService'
import { Spinner, EmptyState } from '../components/Badges'
import { formatDateTime } from '../utils/constants'

const STATUS_STYLES = {
  SYNCED: 'bg-emerald-100 text-emerald-700',
  PENDING: 'bg-amber-100 text-amber-700',
  SYNCING: 'bg-sky-100 text-sky-700',
  FAILED: 'bg-red-100 text-red-700',
  CONFLICT: 'bg-purple-100 text-purple-700',
}

export default function SyncMonitor() {
  const [summary, setSummary] = useState(null)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const [s, r] = await Promise.all([fetchSyncSummary(), fetchSyncStatus()])
    setSummary(s)
    setRecords(r)
    setLoading(false)
  }

  useEffect(() => {
    load()
    const interval = setInterval(load, 8000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ops-950">Synchronization Monitor</h1>
      <p className="mt-1 text-sm text-slate-500">
        Tracks every incident synced from offline sources — the browser's offline queue and the local Edge server —
        into the cloud database.
      </p>

      {loading && !summary ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs uppercase tracking-wide text-slate-400">Total Sync Events</p>
              <p className="mt-1 font-display text-2xl font-semibold text-ops-950">{summary.total}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs uppercase tracking-wide text-emerald-600">Synced</p>
              <p className="mt-1 font-display text-2xl font-semibold text-emerald-800">{summary.synced}</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs uppercase tracking-wide text-amber-600">Pending</p>
              <p className="mt-1 font-display text-2xl font-semibold text-amber-800">{summary.pending}</p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-xs uppercase tracking-wide text-red-600">Failed</p>
              <p className="mt-1 font-display text-2xl font-semibold text-red-800">{summary.failed}</p>
            </div>
          </div>

          <div className="mt-6">
            {records.length === 0 ? (
              <EmptyState title="No sync activity yet" />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Incident ID</th>
                      <th className="px-4 py-3">Source</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Last attempt</th>
                      <th className="px-4 py-3">Synced at</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r) => (
                      <tr key={r.sync_id} className="border-b border-slate-50 last:border-0">
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">{r.incident_id.slice(0, 8)}…</td>
                        <td className="px-4 py-3 text-slate-600">{r.source}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[r.sync_status]}`}>
                            {r.sync_status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(r.last_attempt)}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(r.synced_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
