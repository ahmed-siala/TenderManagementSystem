import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { isAuthenticated } from '../api/authService'

export function ProtectedRoute() {
  const [authed, setAuthed] = useState<boolean>(isAuthenticated())

  useEffect(() => {
    const onLogout = () => setAuthed(false)
    window.addEventListener('auth:logout', onLogout)
    return () => window.removeEventListener('auth:logout', onLogout)
  }, [])

  if (!authed) return <Navigate to="/login" replace />

  return <Outlet />
}

