import { useState } from 'react'
import { api } from '../../../api/client.js'
import { useFetch } from '../../../hooks/useFetch.js'
import { useAction } from '../../../hooks/useAction.js'

const EMPTY_NEW = { name: '', lecturer: '' }

export function useClasses() {
  const classesReq = useFetch('/admin/classes')
  const lecturersReq = useFetch('/admin/users?role=lecturer&status=active')
  const studentsReq = useFetch('/admin/users?role=student&status=active')
  const action = useAction(classesReq.reload)

  const [newClass, setNewClass] = useState(EMPTY_NEW)

  function handleNewChange(e) {
    setNewClass({ ...newClass, [e.target.name]: e.target.value })
  }

  async function handleCreate(e) {
    e.preventDefault()
    const ok = await action.run(() =>
      api('/admin/classes', { method: 'POST', body: newClass })
    )
    if (ok) setNewClass(EMPTY_NEW)
  }

  function rename(cls) {
    const name = window.prompt('New class name:', cls.name)
    if (!name || name.trim() === cls.name) return
    action.run(() => api(`/admin/classes/${cls._id}`, { method: 'PATCH', body: { name } }))
  }

  function setLecturer(cls, lecturerId) {
    action.run(() =>
      api(`/admin/classes/${cls._id}`, { method: 'PATCH', body: { lecturer: lecturerId } })
    )
  }

  function removeClass(cls) {
    if (!window.confirm(`Delete the class "${cls.name}"?`)) return
    action.run(() => api(`/admin/classes/${cls._id}`, { method: 'DELETE' }))
  }

  function addStudent(cls, studentId) {
    return action.run(() =>
      api(`/admin/classes/${cls._id}/students`, { method: 'POST', body: { studentId } })
    )
  }

  function removeStudent(cls, student) {
    action.run(() =>
      api(`/admin/classes/${cls._id}/students/${student._id}`, { method: 'DELETE' })
    )
  }

  return {
    classes: classesReq.data?.classes ?? [],
    lecturers: lecturersReq.data?.users ?? [],
    students: studentsReq.data?.users ?? [],
    loading: classesReq.loading,
    error: classesReq.error || lecturersReq.error || studentsReq.error || action.error,
    busy: action.busy,
    newClass,
    handleNewChange,
    handleCreate,
    rename,
    setLecturer,
    removeClass,
    addStudent,
    removeStudent,
  }
}
