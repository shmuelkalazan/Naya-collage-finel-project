import { useState } from 'react'
import { api } from '../../../api/client.js'
import { useFetch } from '../../../hooks/useFetch.js'
import { useAction } from '../../../hooks/useAction.js'
import { useUnsavedChangesWarning } from '../../../hooks/useUnsavedChangesWarning.js'

export function useAttendance(lessonId) {
  const { data, loading, error, setData } = useFetch(`/lecturer/lessons/${lessonId}/attendance`)
  const action = useAction()

  // Changes not saved yet: { [studentId]: 'present' | 'late' | 'absent' }
  const [edits, setEdits] = useState({})
  const [saved, setSaved] = useState(false)
  const unsaved = Object.keys(edits).length > 0
  useUnsavedChangesWarning(unsaved)

  const students = data?.students ?? []

  function statusOf(student) {
    return edits[student._id] ?? student.status
  }

  function setStatus(studentId, status) {
    setEdits({ ...edits, [studentId]: status })
    setSaved(false)
  }

  function markAll(status) {
    setEdits(Object.fromEntries(students.map((s) => [s._id, status])))
    setSaved(false)
  }

  async function save() {
    const records = students.map((s) => ({ student: s._id, status: statusOf(s) }))
    const ok = await action.run(async () => {
      const fresh = await api(`/lecturer/lessons/${lessonId}/attendance`, {
        method: 'PUT',
        body: { records },
      })
      setData(fresh)
      setEdits({})
    })
    setSaved(ok)
  }

  // How many students have each status (including unsaved changes)
  const counts = { present: 0, late: 0, absent: 0, unmarked: 0 }
  for (const s of students) counts[statusOf(s) ?? 'unmarked'] += 1

  return {
    lesson: data?.lesson ?? null,
    students,
    loading,
    loadError: error,
    saveError: action.error,
    busy: action.busy,
    unsaved,
    saved,
    counts,
    statusOf,
    setStatus,
    markAll,
    save,
  }
}
