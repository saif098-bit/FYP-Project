import { useEffect } from 'react'
import { rememberPage, resumePage } from '../utils/resume'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Splash() {
  return (
    <div className="splash" role="status" aria-live="polite">
      <span className="spinner spinner-lg" aria-hidden="true" />
      <span className="sr-only">Loading…</span>
    </div>
  )
}

export function ProtectedRoute() {
  const { pathname, search } = useLocation()
  const { user, loading } = useAuth()
  useEffect(() => {
    if (user) rememberPage(user, pathname, search)
  }, [user, pathname, search])
  if (loading) return <Splash />
  return user ? <Outlet /> : <Navigate to="/login" replace />
}

export function PublicOnlyRoute() {
  const { user, loading } = useAuth()
  if (loading) return <Splash />
  return user ? <Navigate to={resumePage(user)} replace /> : <Outlet />
}
