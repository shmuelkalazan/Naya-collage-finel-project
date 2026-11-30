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

  // Finished classes are archived: hidden from the lecturer and the schedule,
  // but the students keep their grades and attendance
  function archive(cls) {
    if (
      !window.confirm(
        `Archive "${cls.name}"? It will be hidden from its lecturer and from the students' schedule. ` +
          'Grades and attendance are kept, and you can restore it later.'
      )
    ) {
      return
    }
    action.run(() => api(`/admin/classes/${cls._id}/archive`, { method: 'POST' }))
  }

  function restore(cls) {
    action.run(() => api(`/admin/classes/${cls._id}/restore`, { method: 'POST' }))
  }

  // The server only allows this while the class has no lessons (e.g. created by mistake)
  function removeClass(cls) {
    if (!window.confirm(`Delete the class "${cls.name}"? This can't be undone.`)) return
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

  const allClasses = classesReq.data?.classes ?? []

  return {
    classes: allClasses.filter((c) => !c.archivedAt),
    archivedClasses: allClasses.filter((c) => c.archivedAt),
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
    archive,
    restore,
    removeClass,
    addStudent,
    removeStudent,
  }
}
