
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function ProtectedRoute({
  children,
  roles = [],
}) {
  const {
    user,
    loading,
    authError,
    isAuthenticated,
  } = useAuth()

  if (loading) {
    return <p role="status">Checking your session...</p>
  }

  if (authError && !isAuthenticated) {
    return (
      <p role="alert">
        Unable to verify your session. Please refresh
        and try again.
      </p>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (roles.length && !roles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return children
}

