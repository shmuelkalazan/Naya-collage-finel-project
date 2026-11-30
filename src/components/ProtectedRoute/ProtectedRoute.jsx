import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth.js'

// Wrap pages that need a logged-in user, optionally with a specific role:
//   <ProtectedRoute roles={['admin']}><AdminLayout /></ProtectedRoute>
// The server checks permissions again - this only decides what to show.
function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  // Wait until the server confirms who is logged in (the saved user may be outdated)
  if (loading) {
    return <p className="page__lead">Loading…</p>
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return children ?? <Outlet />
}

export default ProtectedRoute
