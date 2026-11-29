import { useRef, useState } from 'react'
import { api } from '../../../api/client.js'
import { useFetch } from '../../../hooks/useFetch.js'
import { useAction } from '../../../hooks/useAction.js'

const EMPTY_LESSON = { title: '', type: 'lesson', date: '', startTime: '', endTime: '' }

export function useClassDetails(classId) {
  const classReq = useFetch(`/lecturer/classes/${classId}`)
  const lessonsReq = useFetch(`/lecturer/classes/${classId}/lessons`)
  const action = useAction(lessonsReq.reload)

  // The schedule form is used both to add a lesson and to edit one
  const [form, setForm] = useState(EMPTY_LESSON)
  const [editingId, setEditingId] = useState(null)
  const formRef = useRef(null)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const ok = await action.run(() =>
      editingId
        ? api(`/lecturer/lessons/${editingId}`, { method: 'PATCH', body: form })
        : api(`/lecturer/classes/${classId}/lessons`, { method: 'POST', body: form })
    )
    if (ok) {
      setForm(EMPTY_LESSON)
      setEditingId(null)
    }
  }

  function startEdit(lesson) {
    setEditingId(lesson._id)
    setForm({
      title: lesson.title,
      type: lesson.type,
      date: lesson.date,
      startTime: lesson.startTime,
      endTime: lesson.endTime,
    })
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(EMPTY_LESSON)
  }

  // Soft delete: the lesson stays in the schedule marked "Cancelled"
  function cancelLesson(lesson) {
    const what = lesson.type === 'exam' ? 'exam' : 'lesson'
    if (
      !window.confirm(
        `Cancel the ${what} "${lesson.title}"? Students will see it as cancelled. You can restore it later.`
      )
    ) {
      return
    }
    if (lesson._id === editingId) cancelEdit()
    action.run(() => api(`/lecturer/lessons/${lesson._id}/cancel`, { method: 'POST' }))
  }

  function restoreLesson(lesson) {
    action.run(() => api(`/lecturer/lessons/${lesson._id}/restore`, { method: 'POST' }))
  }

  return {
    cls: classReq.data?.class ?? null,
    lessons: lessonsReq.data?.lessons ?? [],
    loading: classReq.loading || lessonsReq.loading,
    loadError: classReq.error || lessonsReq.error,
    actionError: action.error,
    busy: action.busy,
    form,
    formRef,
    editingId,
    handleChange,
    handleSubmit,
    startEdit,
    cancelEdit,
    cancelLesson,
    restoreLesson,
  }
}
