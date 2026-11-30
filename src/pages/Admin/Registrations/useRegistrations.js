import { useState } from 'react'
import { api } from '../../../api/client.js'
import { useFetch } from '../../../hooks/useFetch.js'
import { useAction } from '../../../hooks/useAction.js'

export function useRegistrations() {
  const { data, error, loading, reload } = useFetch('/admin/users?status=pending')
  const action = useAction(reload)
  // The role the admin picked for each pending user: { [userId]: 'student' | 'lecturer' }
  const [roles, setRoles] = useState({})

  function setRole(user, role) {
    setRoles((prev) => ({ ...prev, [user._id]: role }))
  }

  function approve(user) {
    const role = roles[user._id]
    if (!role) return
    action.run(() =>
      api(`/admin/users/${user._id}/approve`, { method: 'PATCH', body: { role } })
    )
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
    roles,
    setRole,
    approve,
    reject,
  }
}
