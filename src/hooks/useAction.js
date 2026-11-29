import { useState } from 'react'

// Runs a change on the server (POST / PATCH / DELETE) and tracks busy + error state.
//   const action = useAction(reload)
//   await action.run(() => api('/admin/users/1', { method: 'DELETE' }))
// run() returns true on success, so a form can reset itself afterwards.
export function useAction(onSuccess) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run(request) {
    setBusy(true)
    setError('')
    try {
      await request()
      onSuccess?.()
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, run }
}
