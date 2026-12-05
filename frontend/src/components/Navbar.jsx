import React from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import OfflineIndicator from './OfflineIndicator'

const NAV_BY_ROLE = {
  CITIZEN: [
    { to: '/citizen', label: 'My Reports' },
    { to: '/citizen/report', label: 'Report Emergency' },
  ],
  RESPONDER: [
    { to: '/responder', label: 'Assigned Incidents' },
  ],
  ADMIN: [
    { to: '/admin', label: 'Dashboard' },
    { to: '/admin/incidents', label: 'Incidents' },
    { to: '/admin/users', label: 'Users' },
    { to: '/admin/sync', label: 'Sync Monitor' },
  ],
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const links = user ? NAV_BY_ROLE[user.role] || [] : []

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ops-900 font-display text-sm font-bold text-white">R</span>
            <span className="font-display text-lg font-semibold tracking-tight text-ops-950">ResQCloud</span>
          </Link>
          {user && (
            <nav className="hidden items-center gap-1 sm:flex">
              {links.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                    location.pathname === link.to
                      ? 'bg-ops-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <div className="flex items-center gap-3">
          {user && <OfflineIndicator />}
          {user ? (
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-ops-950">{user.name}</p>
                <p className="text-xs text-slate-500">{user.role}</p>
              </div>
              <button
                onClick={handleLogout}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Log out
              </button>
            </div>
          ) : (
            <Link to="/login" className="rounded-lg bg-ops-800 px-4 py-1.5 text-sm font-semibold text-white hover:bg-ops-700">
              Log in
            </Link>
          )}
        </div>
      </div>
      {user && (
        <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-1.5 sm:hidden">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium ${
                location.pathname === link.to ? 'bg-ops-900 text-white' : 'text-slate-600'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  )
}
