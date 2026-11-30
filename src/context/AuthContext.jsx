import { useEffect, useState } from 'react'
import { api, onUnauthorized } from '../api/client.js'
import { AuthContext } from './useAuth.js'

// The token is in an httpOnly cookie (set by the server).
// Here we only keep the user's name, email and role so the UI can show them right away.
const USER_KEY = 'user'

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
    if (user) {
      localStorage.setItem(
        USER_KEY,
        JSON.stringify({ name: user.name, email: user.email, role: user.role })
      )
    }
    else localStorage.removeItem(USER_KEY)
  } catch {
    // storage blocked (e.g. private mode) - the cookie still keeps the user logged in
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSavedUser)
  // true while we ask the server if the login cookie is still valid
  const [loading, setLoading] = useState(true)

  // Any request answered with 401 (session expired, password changed elsewhere...):
  // forget the user, so the header updates and ProtectedRoute sends them to the login page
  useEffect(() => {
    onUnauthorized(() => {
      setUser(null)
      saveUser(null)
    })
    return () => onUnauthorized(null)
  }, [])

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
        // Only log out if the cookie was rejected (401) or the account isn't active (403),
        // not if the server is down
        if (!cancelled && (err.status === 401 || err.status === 403)) {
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

  // Registering does not log in: the account must be approved by an admin first.
  // Returns the server's message to show the user.
  async function register(name, email, password) {
    const data = await api('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    })
    return data.message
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

  // After the user edits their profile: show the new name everywhere (e.g. the header)
  function updateUser(updatedUser) {
    startSession(updatedUser)
  }

  const value = { user, loading, login, register, logout, updateUser }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
