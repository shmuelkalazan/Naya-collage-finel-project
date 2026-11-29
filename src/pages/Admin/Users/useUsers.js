import { useState } from 'react'
import { api } from '../../../api/client.js'
import { useFetch } from '../../../hooks/useFetch.js'
import { useAction } from '../../../hooks/useAction.js'

const EMPTY_NEW = { name: '', email: '', password: '' }

export function useUsers() {
  const [role, setRole] = useState('student')
  // 'active' or 'inactive' (deactivated)
  const [status, setStatus] = useState('active')
  const { data, error, loading, reload } = useFetch(`/admin/users?role=${role}&status=${status}`)
  const action = useAction(reload)

  // "Add" form
  const [newUser, setNewUser] = useState(EMPTY_NEW)
  // The row being edited (only one at a time)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ ...EMPTY_NEW })

  function changeRole(nextRole) {
    setRole(nextRole)
    setEditingId(null)
  }

  function changeStatus(nextStatus) {
    setStatus(nextStatus)
    setEditingId(null)
  }

  function handleNewChange(e) {
    setNewUser({ ...newUser, [e.target.name]: e.target.value })
  }

  async function handleCreate(e) {
    e.preventDefault()
    const ok = await action.run(() =>
      api('/admin/users', { method: 'POST', body: { ...newUser, role } })
    )
    if (ok) setNewUser(EMPTY_NEW)
  }

  function startEdit(user) {
    setEditingId(user._id)
    setEditForm({ name: user.name, email: user.email, password: '' })
  }

  function cancelEdit() {
    setEditingId(null)
  }

  function handleEditChange(e) {
    setEditForm({ ...editForm, [e.target.name]: e.target.value })
  }

  async function saveEdit(e) {
    e.preventDefault()
    const body = { name: editForm.name, email: editForm.email }
    // Empty password = keep the current one
    if (editForm.password) body.password = editForm.password

    const ok = await action.run(() =>
      api(`/admin/users/${editingId}`, { method: 'PATCH', body })
    )
    if (ok) setEditingId(null)
  }

  // Instead of deleting: the user can't log in anymore, but nothing is lost
  function deactivate(user) {
    if (
      !window.confirm(
        `Deactivate ${user.name}? They won't be able to log in and will be hidden from their classes. ` +
          'Their grades and attendance are kept, and you can reactivate them later.'
      )
    ) {
      return
    }
    if (user._id === editingId) cancelEdit()
    action.run(() => api(`/admin/users/${user._id}/deactivate`, { method: 'PATCH' }))
  }

  function reactivate(user) {
    action.run(() => api(`/admin/users/${user._id}/reactivate`, { method: 'PATCH' }))
  }

  return {
    role,
    changeRole,
    status,
    changeStatus,
    users: data?.users ?? [],
    loading,
    error: error || action.error,
    busy: action.busy,
    newUser,
    handleNewChange,
    handleCreate,
    editingId,
    editForm,
    startEdit,
    cancelEdit,
    handleEditChange,
    saveEdit,
    deactivate,
    reactivate,
  }
}
