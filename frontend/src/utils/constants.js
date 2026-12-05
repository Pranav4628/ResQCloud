export const CATEGORIES = [
  'Medical', 'Fire', 'Flood', 'Earthquake', 'Accident', 'Landslide', 'Cyclone', 'Other',
]

export const STATUSES = [
  'REPORTED', 'VERIFIED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED',
]

export const PRIORITY_COLORS = {
  LOW: { bg: 'bg-emerald-100', text: 'text-emerald-800', dot: 'bg-signal-low' },
  MEDIUM: { bg: 'bg-amber-100', text: 'text-amber-800', dot: 'bg-signal-medium' },
  HIGH: { bg: 'bg-orange-100', text: 'text-orange-800', dot: 'bg-signal-high' },
  CRITICAL: { bg: 'bg-red-100', text: 'text-red-800', dot: 'bg-signal-critical' },
}

export const STATUS_COLORS = {
  REPORTED: 'bg-slate-200 text-slate-700',
  VERIFIED: 'bg-sky-100 text-sky-700',
  ASSIGNED: 'bg-indigo-100 text-indigo-700',
  IN_PROGRESS: 'bg-amber-100 text-amber-700',
  RESOLVED: 'bg-emerald-100 text-emerald-700',
  CLOSED: 'bg-slate-300 text-slate-800',
}

export const CATEGORY_ICONS = {
  Medical: '🚑',
  Fire: '🔥',
  Flood: '🌊',
  Earthquake: '🏚️',
  Accident: '🚗',
  Landslide: '⛰️',
  Cyclone: '🌀',
  Other: '⚠️',
}

export function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleString(undefined, {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export function timeAgo(iso) {
  if (!iso) return '—'
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}
