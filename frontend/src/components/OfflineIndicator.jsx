import React from 'react'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { Spinner } from './Badges'

export default function OfflineIndicator() {
  const { isOnline, pendingCount, syncing, triggerManualSync } = useOnlineStatus()

  if (isOnline && pendingCount === 0 && !syncing) {
    return (
      <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        Online
      </div>
    )
  }

  if (!isOnline) {
    return (
      <button
        onClick={triggerManualSync}
        className="flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800"
        title="You're offline. Reports are being saved locally and will sync automatically once you're back online."
      >
        <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
        Offline Mode {pendingCount > 0 && `· ${pendingCount} queued`}
      </button>
    )
  }

  return (
    <button
      onClick={triggerManualSync}
      className="flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800"
    >
      {syncing ? <Spinner size="h-3 w-3" /> : <span className="h-2 w-2 rounded-full bg-sky-500" />}
      {syncing ? 'Syncing…' : `${pendingCount} report(s) pending sync — tap to sync`}
    </button>
  )
}
