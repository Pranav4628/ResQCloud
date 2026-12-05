import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'

import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import CitizenDashboard from './pages/CitizenDashboard'
import ReportIncident from './pages/ReportIncident'
import ResponderDashboard from './pages/ResponderDashboard'
import AdminDashboard from './pages/AdminDashboard'
import ManageIncidents from './pages/ManageIncidents'
import ManageUsers from './pages/ManageUsers'
import SyncMonitor from './pages/SyncMonitor'
import IncidentDetail from './pages/IncidentDetail'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Citizen */}
        <Route path="/citizen" element={<ProtectedRoute allowedRoles={['CITIZEN']}><CitizenDashboard /></ProtectedRoute>} />
        <Route path="/citizen/report" element={<ProtectedRoute allowedRoles={['CITIZEN']}><ReportIncident /></ProtectedRoute>} />
        <Route path="/citizen/incident/:incidentId" element={<ProtectedRoute allowedRoles={['CITIZEN']}><IncidentDetail /></ProtectedRoute>} />

        {/* Responder */}
        <Route path="/responder" element={<ProtectedRoute allowedRoles={['RESPONDER']}><ResponderDashboard /></ProtectedRoute>} />
        <Route path="/responder/incident/:incidentId" element={<ProtectedRoute allowedRoles={['RESPONDER']}><IncidentDetail /></ProtectedRoute>} />

        {/* Admin */}
        <Route path="/admin" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/incidents" element={<ProtectedRoute allowedRoles={['ADMIN']}><ManageIncidents /></ProtectedRoute>} />
        <Route path="/admin/incident/:incidentId" element={<ProtectedRoute allowedRoles={['ADMIN']}><IncidentDetail /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['ADMIN']}><ManageUsers /></ProtectedRoute>} />
        <Route path="/admin/sync" element={<ProtectedRoute allowedRoles={['ADMIN']}><SyncMonitor /></ProtectedRoute>} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  )
}
