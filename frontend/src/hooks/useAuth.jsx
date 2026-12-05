import React, { createContext, useContext, useEffect, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('resqcloud_user')
    return stored ? JSON.parse(stored) : null
  })
  const [loading, setLoading] = useState(false)

  const login = async (email, password) => {
    setLoading(true)
    try {
      const response = await api.post('/api/auth/login-json', { email, password })
      const { access_token, user: userData } = response.data
      localStorage.setItem('resqcloud_token', access_token)
      localStorage.setItem('resqcloud_user', JSON.stringify(userData))
      setUser(userData)
      return userData
    } finally {
      setLoading(false)
    }
  }

  const register = async (payload) => {
    setLoading(true)
    try {
      const response = await api.post('/api/auth/register', payload)
      return response.data
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('resqcloud_token')
    localStorage.removeItem('resqcloud_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
