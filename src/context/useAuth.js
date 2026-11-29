import { createContext, useContext } from 'react'

// Kept in its own file (not in AuthContext.jsx) so Vite Fast Refresh keeps working:
// a .jsx file should only export components.
export const AuthContext = createContext(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
