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

/**
 * Format an ISO 8601 datetime string to IST display format.
 * Always shows India Standard Time (IST, UTC+5:30), regardless of browser timezone.
 * Example: "2024-09-20T15:30:45+05:30" → "20 Sep 2024, 03:30 PM IST"
 *
 * @param {string} iso - ISO 8601 datetime string from the API
 * @returns {string} Formatted datetime in IST
 */
export function formatDateTime(iso) {
  if (!iso) return '—'
  try {
    const date = new Date(iso)
    // Use Intl.DateTimeFormat to reliably convert to IST
    // This works across all browsers and doesn't depend on system timezone
    const formatter = new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'Asia/Kolkata',
    })
    return formatter.format(date) + ' IST'
  } catch (err) {
    return iso
  }
}

/**
 * Calculate how long ago a datetime was, relative to IST now.
 * Example: "2024-09-20T15:30:45+05:30" → "5m ago" or "2h ago"
 *
 * @param {string} iso - ISO 8601 datetime string from the API
 * @returns {string} Relative time like "5m ago", "2h ago", etc.
 */
export function timeAgo(iso) {
  if (!iso) return '—'
  try {
    const date = new Date(iso)

    // Get current time formatted as IST string, then parse back to get IST timestamp
    // This ensures we compare times in the same timezone
    const istNowFormatter = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'Asia/Kolkata',
      hour12: false,
    })

    // Get IST time parts
    const parts = istNowFormatter.formatToParts(new Date())
    const istDateObj = {
      year: parts.find(p => p.type === 'year').value,
      month: parts.find(p => p.type === 'month').value,
      day: parts.find(p => p.type === 'day').value,
      hour: parts.find(p => p.type === 'hour').value,
      minute: parts.find(p => p.type === 'minute').value,
      second: parts.find(p => p.type === 'second').value,
    }

    // Create IST date for comparison (UTC equivalent would be IST time minus 5:30)
    const istNow = new Date(`${istDateObj.year}-${istDateObj.month}-${istDateObj.day}T${istDateObj.hour}:${istDateObj.minute}:${istDateObj.second}Z`)
    // Adjust for IST offset (+5:30 = +330 minutes = +19800 seconds)
    istNow.setTime(istNow.getTime() - 19800000)

    const diffMs = istNow - date
    const mins = Math.floor(diffMs / 60000)

    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`

    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`

    const days = Math.floor(hrs / 24)
    return `${days}d ago`
  } catch (err) {
    return iso
  }
}
