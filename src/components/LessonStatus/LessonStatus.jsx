import { formatDate, formatDay, weekday, LESSON_TYPE_LABELS } from '../../utils/format.js'

// What the lesson was before its last edit, only the parts that changed:
// ["Sun 15/11/2026", "09:00–12:00", "\"Web security\""]
function changedParts(lesson) {
  const prev = lesson.previous
  if (!prev) return []

  const parts = []
  if (prev.date !== lesson.date) parts.push(`${weekday(prev.date)} ${formatDay(prev.date)}`)
  if (prev.startTime !== lesson.startTime || prev.endTime !== lesson.endTime) {
    parts.push(`${prev.startTime}–${prev.endTime}`)
  }
  if (prev.title !== lesson.title) parts.push(`"${prev.title}"`)
  if (prev.type !== lesson.type) parts.push(LESSON_TYPE_LABELS[prev.type])
  return parts
}

// Class name for a lesson's table row: grey when it's over, crossed out when cancelled
export function lessonRowClass(lesson, isPast) {
  if (lesson.cancelledAt) return 'table__row--muted table__row--cancelled'
  return isPast ? 'table__row--muted' : undefined
}

// Title cell content: the title, a "Cancelled" / "Edited" label,
// and a short note with what the lesson was before it was edited.
// Used by both the lecturer's and the student's schedule.
function LessonStatus({ lesson }) {
  const was = changedParts(lesson)

  return (
    <>
      <span className="lesson-title">{lesson.title}</span>
      {lesson.cancelledAt ? (
        <>
          {' '}
          <span className="badge badge--cancelled" title={`Cancelled on ${formatDate(lesson.cancelledAt)}`}>
            Cancelled
          </span>
        </>
      ) : (
        lesson.editedAt && (
          <>
            {' '}
            <span className="badge badge--edited" title={`Edited on ${formatDate(lesson.editedAt)}`}>
              Edited
            </span>
          </>
        )
      )}
      {was.length > 0 && <span className="lesson-note">Was: {was.join(' · ')}</span>}
    </>
  )
}

export default LessonStatus
