import { formatDay, weekday, LESSON_TYPE_LABELS } from '../../utils/format.js'

// Table cells that describe a lesson - shared by the student's tables
export function DateCell({ lesson }) {
  return (
    <td>
      {weekday(lesson.date)} {formatDay(lesson.date)}
    </td>
  )
}

export function TimeCell({ lesson }) {
  return (
    <td>
      {lesson.startTime}–{lesson.endTime}
    </td>
  )
}

export function TypeBadge({ type }) {
  return <span className={`badge badge--${type}`}>{LESSON_TYPE_LABELS[type]}</span>
}
