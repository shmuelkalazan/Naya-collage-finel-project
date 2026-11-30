import { useState } from 'react'
import { api } from '../../../api/client.js'
import { useFetch } from '../../../hooks/useFetch.js'
import { useAction } from '../../../hooks/useAction.js'
import { useUnsavedChangesWarning } from '../../../hooks/useUnsavedChangesWarning.js'

// Turn what was typed into a score for the server: '' -> null (no grade), '85' -> 85
function parseScore(text) {
  const trimmed = String(text).trim()
  if (trimmed === '') return null
  const score = Number(trimmed)
  return Number.isFinite(score) && score >= 0 && score <= 100 ? score : NaN
}

export function useGrades(lessonId) {
  const { data, loading, error, setData } = useFetch(`/lecturer/lessons/${lessonId}/grades`)
  const action = useAction()

  // Scores typed but not saved yet: { [studentId]: '85' }
  const [edits, setEdits] = useState({})
  const [saved, setSaved] = useState(false)
  const [formError, setFormError] = useState('')
  const unsaved = Object.keys(edits).length > 0
  useUnsavedChangesWarning(unsaved)

  const students = data?.students ?? []

  // What the input shows: the typed text, or the saved score, or empty
  function valueOf(student) {
    return edits[student._id] ?? (student.score ?? '')
  }

  function setScore(studentId, text) {
    setEdits({ ...edits, [studentId]: text })
    setSaved(false)
  }

  async function save() {
    setFormError('')
    const records = students.map((s) => ({ student: s._id, score: parseScore(valueOf(s)) }))

    const invalid = students.filter((s, i) => Number.isNaN(records[i].score))
    if (invalid.length > 0) {
      setFormError(
        `Scores must be numbers from 0 to 100. Check: ${invalid.map((s) => s.name).join(', ')}`
      )
      return
    }

    const ok = await action.run(async () => {
      const fresh = await api(`/lecturer/lessons/${lessonId}/grades`, {
        method: 'PUT',
        body: { records },
      })
      setData(fresh)
      setEdits({})
    })
    setSaved(ok)
  }

  // Average of the saved grades
  const graded = students.filter((s) => s.score !== null)
  const average = graded.length
    ? Math.round((graded.reduce((sum, s) => sum + s.score, 0) / graded.length) * 10) / 10
    : null

  return {
    lesson: data?.lesson ?? null,
    students,
    loading,
    loadError: error,
    saveError: formError || action.error,
    busy: action.busy,
    unsaved,
    saved,
    gradedCount: graded.length,
    average,
    valueOf,
    setScore,
    save,
  }
}
