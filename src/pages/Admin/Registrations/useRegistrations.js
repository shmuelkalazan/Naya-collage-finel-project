import { api } from '../../../api/client.js'
import { useFetch } from '../../../hooks/useFetch.js'
import { useAction } from '../../../hooks/useAction.js'

export function useRegistrations() {
  const { data, error, loading, reload } = useFetch('/admin/users?status=pending')
  const action = useAction(reload)

  function approve(user) {
    action.run(() => api(`/admin/users/${user._id}/approve`, { method: 'PATCH' }))
  }

  function reject(user) {
    if (!window.confirm(`Reject ${user.name}? Their registration will be deleted.`)) return
    action.run(() => api(`/admin/users/${user._id}`, { method: 'DELETE' }))
  }

  return {
    users: data?.users ?? [],
    loading,
    error: error || action.error,
    busy: action.busy,
    approve,
    reject,
  }
}
