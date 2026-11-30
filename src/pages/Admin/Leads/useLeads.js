import { api } from '../../../api/client.js'
import { useFetch } from '../../../hooks/useFetch.js'
import { useAction } from '../../../hooks/useAction.js'

export function useLeads() {
  const { data, error, loading, reload, setData } = useFetch('/admin/leads')
  const action = useAction()

  function toggleHandled(lead) {
    const handled = !lead.handled
    // Tick the box right away (and keep the row where it is);
    // the server saves it in the background. If saving fails, reload the real state.
    setData({ leads: data.leads.map((l) => (l._id === lead._id ? { ...l, handled } : l)) })
    action
      .run(() => api(`/admin/leads/${lead._id}`, { method: 'PATCH', body: { handled } }))
      .then((ok) => !ok && reload())
  }

  function remove(lead) {
    if (!window.confirm(`Delete the message from ${lead.name}?`)) return
    action
      .run(() => api(`/admin/leads/${lead._id}`, { method: 'DELETE' }))
      .then((ok) => ok && reload())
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
