import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../api/client.js'

// The token is in an httpOnly cookie (set by the server).
// Here we only keep the user's name and email so the UI can show them right away.
const USER_KEY = 'user'
const AuthContext = createContext(null)

function readSavedUser() {
  try {
    const saved = JSON.parse(localStorage.getItem(USER_KEY))
    return saved?.name && saved?.email ? saved : null
  } catch {
    return null
  }
}

function saveUser(user) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify({ name: user.name, email: user.email }))
    else localStorage.removeItem(USER_KEY)
  } catch {
    // storage blocked (e.g. private mode) - the cookie still keeps the user logged in
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSavedUser)
  // true while we ask the server if the login cookie is still valid
  const [loading, setLoading] = useState(true)

  // On page load: check the cookie with the server (localStorage alone can't be trusted).
  useEffect(() => {
    let cancelled = false
    api('/auth/me')
      .then((data) => {
        if (cancelled) return
        setUser(data.user)
        saveUser(data.user)
      })
      .catch((err) => {
        // Only log out if the cookie was rejected, not if the server is down
        if (!cancelled && err.status === 401) {
          setUser(null)
          saveUser(null)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function startSession(newUser) {
    setUser(newUser)
    saveUser(newUser)
    return newUser
  }

  async function login(email, password) {
    const data = await api('/auth/login', { method: 'POST', body: { email, password } })
    return startSession(data.user)
  }

  async function register(name, email, password) {
    const data = await api('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    })
    return startSession(data.user)
  }

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch {
      // even if the server can't be reached, log out on this side
    }
    setUser(null)
    saveUser(null)
  }

  const value = { user, loading, login, register, logout }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
