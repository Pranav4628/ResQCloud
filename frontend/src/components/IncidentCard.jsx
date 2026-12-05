import React from 'react'
import { Link } from 'react-router-dom'
import { PriorityBadge, StatusBadge, CategoryTag } from './Badges'
import { formatDateTime, timeAgo } from '../utils/constants'

export default function IncidentCard({ incident, linkTo, showSyncBadge }) {
  const content = (
    <div className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-ops-600 hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryTag category={incident.category} />
          <StatusBadge status={incident.status} />
          <PriorityBadge priority={incident.priority} />
          {incident.is_duplicate && (
            <span className="inline-flex items-center rounded-full bg-purple-100 px-2.5 py-1 text-xs font-semibold text-purple-700">
              Possible duplicate ({Math.round((incident.duplicate_confidence || 0) * 100)}%)
            </span>
          )}
          {showSyncBadge && incident.synced === false && (
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
              Pending sync
            </span>
          )}
        </div>
        <span className="whitespace-nowrap text-xs text-slate-400" title={formatDateTime(incident.created_at)}>
          {timeAgo(incident.created_at)}
        </span>
      </div>
      <p className="mt-3 text-sm text-ops-900">{incident.description}</p>
      <p className="mt-2 text-xs text-slate-500">📍 {incident.location_name || `${incident.latitude?.toFixed(4)}, ${incident.longitude?.toFixed(4)}`}</p>
    </div>
  )

  if (linkTo) {
    return <Link to={linkTo}>{content}</Link>
  }
  return content
}
