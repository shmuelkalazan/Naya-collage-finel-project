import { api } from '../../../api/client.js'
import { useFetch } from '../../../hooks/useFetch.js'
import { useAction } from '../../../hooks/useAction.js'

export function useLeads() {
  const { data, error, loading, reload } = useFetch('/admin/leads')
  const action = useAction(reload)

  function toggleHandled(lead) {
    action.run(() =>
      api(`/admin/leads/${lead._id}`, { method: 'PATCH', body: { handled: !lead.handled } })
    )
  }

  function remove(lead) {
    if (!window.confirm(`Delete the message from ${lead.name}?`)) return
    action.run(() => api(`/admin/leads/${lead._id}`, { method: 'DELETE' }))
  }

  return {
    leads: data?.leads ?? [],
    loading,
    error: error || action.error,
    busy: action.busy,
    toggleHandled,
    remove,
  }
}
