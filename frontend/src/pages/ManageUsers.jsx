import React, { useEffect, useState } from 'react'
import { fetchUsers, deleteUser } from '../services/adminService'
import { Spinner, Button, EmptyState } from '../components/Badges'
import { formatDateTime } from '../utils/constants'

const ROLE_STYLES = {
  ADMIN: 'bg-ops-900 text-white',
  RESPONDER: 'bg-sky-100 text-sky-700',
  CITIZEN: 'bg-slate-100 text-slate-700',
}

export default function ManageUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [roleFilter, setRoleFilter] = useState('')

  const load = async () => {
    setLoading(true)
    const data = await fetchUsers(roleFilter || undefined)
    setUsers(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [roleFilter])

  const handleDelete = async (userId) => {
    if (!window.confirm('Remove this user? This cannot be undone.')) return
    await deleteUser(userId)
    await load()
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-ops-950">Manage Users</h1>
      <p className="mt-1 text-sm text-slate-500">All registered citizens, responders and administrators.</p>

      <div className="mt-4 flex gap-2">
        {['', 'CITIZEN', 'RESPONDER', 'ADMIN'].map((r) => (
          <button
            key={r || 'ALL'}
            onClick={() => setRoleFilter(r)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
              roleFilter === r ? 'border-ops-800 bg-ops-800 text-white' : 'border-slate-300 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {r || 'All'}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : users.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.user_id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
                    <td className="px-4 py-3 font-medium text-ops-900">{u.name}</td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3 text-slate-600">{u.phone || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ROLE_STYLES[u.role]}`}>{u.role}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(u.created_at)}</td>
                    <td className="px-4 py-3">
                      {u.role !== 'ADMIN' && (
                        <button onClick={() => handleDelete(u.user_id)} className="text-xs font-medium text-red-600 hover:underline">
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
