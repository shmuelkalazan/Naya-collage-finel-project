// Small wrapper around fetch for talking to our server.
// In development Vite forwards /api to http://localhost:5000 (see vite.config.js).
// The login token lives in an httpOnly cookie that the browser sends automatically.

// Called when the server says the login is no longer valid (401), e.g. the session
// expired or the password was changed on another device. AuthContext sets it to log out,
// and ProtectedRoute then sends the user to the login page.
let handleUnauthorized = null

export function onUnauthorized(handler) {
  handleUnauthorized = handler
}

// A 401 from these means "wrong email or password", not "your session ended"
const LOGIN_PATHS = ['/auth/login']

export async function api(path, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include', // send the login cookie
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Cannot reach the server. Is it running?')
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`)
    err.status = res.status
    if (res.status === 401 && !LOGIN_PATHS.includes(path)) handleUnauthorized?.(err)
    throw err
  }
  return data
}
