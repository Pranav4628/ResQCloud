import React from 'react'
import { PRIORITY_COLORS, STATUS_COLORS, CATEGORY_ICONS } from '../utils/constants'

export function PriorityBadge({ priority }) {
  if (!priority) return <span className="text-xs text-slate-400">Not yet classified</span>
  const colors = PRIORITY_COLORS[priority] || PRIORITY_COLORS.LOW
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${colors.bg} ${colors.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${colors.dot}`} />
      {priority}
    </span>
  )
}

export function StatusBadge({ status }) {
  const cls = STATUS_COLORS[status] || 'bg-slate-200 text-slate-700'
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

export function CategoryTag({ category }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-ops-900/5 px-2 py-1 text-xs font-medium text-ops-800">
      <span>{CATEGORY_ICONS[category] || '⚠️'}</span>
      {category}
    </span>
  )
}

export function Spinner({ size = 'h-5 w-5' }) {
  return (
    <div className={`${size} animate-spin rounded-full border-2 border-slate-300 border-t-ops-700`} />
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <p className="font-display text-lg font-semibold text-ops-900">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50'
  const variants = {
    primary: 'bg-ops-800 text-white hover:bg-ops-700',
    danger: 'bg-signal-critical text-white hover:bg-red-600',
    ghost: 'bg-white text-ops-800 border border-slate-300 hover:bg-slate-50',
    subtle: 'bg-slate-100 text-ops-800 hover:bg-slate-200',
  }
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  )
}
