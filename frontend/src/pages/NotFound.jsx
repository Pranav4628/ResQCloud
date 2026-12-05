import React from 'react'
import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center px-4 text-center">
      <p className="font-display text-6xl font-semibold text-ops-900">404</p>
      <p className="mt-2 text-sm text-slate-500">This page doesn't exist.</p>
      <Link to="/" className="mt-6 rounded-lg bg-ops-800 px-4 py-2 text-sm font-semibold text-white hover:bg-ops-700">
        Go home
      </Link>
    </div>
  )
}
