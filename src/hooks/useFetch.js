import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client.js'

// Loads data from the server (GET) when the component mounts or `path` changes.
// Call reload() after you change something to fetch fresh data,
// or setData(newData) when the server already sent the fresh data back.
export function useFetch(path) {
  // Remember which path the result belongs to, so after `path` changes
  // we never show the previous path's data while the new one loads.
  const [result, setResult] = useState({ path: null, data: null, error: '' })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    api(path)
      .then((data) => {
        if (!cancelled) setResult({ path, data, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setResult({ path, data: null, error: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [path, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  // Replace the data directly, e.g. with the fresh copy a save request returned
  const setData = useCallback((data) => setResult({ path, data, error: '' }), [path])

  const isCurrent = result.path === path
  return {
    data: isCurrent ? result.data : null,
    error: isCurrent ? result.error : '',
    loading: !isCurrent,
    reload,
    setData,
  }
}
