import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProfileGate() {
  const { activeProfile } = useAuth()

  if (!activeProfile) {
    return <Navigate to="/profiles/pick" replace />
  }

  return <Outlet />
}
