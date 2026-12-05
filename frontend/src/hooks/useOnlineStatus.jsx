import React, { createContext, useContext, useEffect, useState } from 'react'
import { initAutoSync, runSync, onSyncEvent } from '../services/syncEngine'
import { getPendingCount } from '../services/offlineDb'

const OnlineStatusContext = createContext(null)

export function OnlineStatusProvider({ children }) {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [pendingCount, setPendingCount] = useState(0)
  const [syncing, setSyncing] = useState(false)
  const [lastSyncMessage, setLastSyncMessage] = useState(null)

  const refreshPendingCount = async () => {
    const count = await getPendingCount()
    setPendingCount(count)
  }

  useEffect(() => {
    initAutoSync()
    refreshPendingCount()

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    const unsubscribe = onSyncEvent((event) => {
      if (event.type === 'sync-start') setSyncing(true)
      if (event.type === 'sync-complete') {
        setSyncing(false)
        setLastSyncMessage(`Synced ${event.synced} report(s)${event.failed ? `, ${event.failed} failed` : ''}`)
        refreshPendingCount()
      }
      if (event.type === 'sync-idle') {
        setSyncing(false)
        refreshPendingCount()
      }
      if (event.type === 'sync-error') {
        setSyncing(false)
      }
    })

    const interval = setInterval(refreshPendingCount, 5000)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      unsubscribe()
      clearInterval(interval)
    }
  }, [])

  const triggerManualSync = async () => {
    await runSync()
    await refreshPendingCount()
  }

  return (
    <OnlineStatusContext.Provider
      value={{ isOnline, pendingCount, syncing, lastSyncMessage, refreshPendingCount, triggerManualSync }}
    >
      {children}
    </OnlineStatusContext.Provider>
  )
}

export function useOnlineStatus() {
  const ctx = useContext(OnlineStatusContext)
  if (!ctx) throw new Error('useOnlineStatus must be used within OnlineStatusProvider')
  return ctx
}
