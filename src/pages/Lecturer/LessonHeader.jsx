import { Link } from 'react-router-dom'
import { formatDay, weekday, LESSON_TYPE_LABELS } from '../../utils/format.js'

// Top of the attendance and grades pages: back link, title and lesson details
function LessonHeader({ lesson, title }) {
  return (
    <>
      <Link to={`/lecturer/classes/${lesson.class._id}`} className="back-link">
        ← {lesson.class.name}
      </Link>
      <h1 className="page__title">{title}</h1>
      <p className="page__meta">
        <span className={`badge badge--${lesson.type}`}>{LESSON_TYPE_LABELS[lesson.type]}</span>{' '}
        {lesson.title} · {weekday(lesson.date)} {formatDay(lesson.date)} · {lesson.startTime}–
        {lesson.endTime}
        {lesson.cancelledAt && (
          <>
            {' '}
            <span className="badge badge--cancelled">Cancelled</span>
          </>
        )}
      </p>
      {lesson.cancelledAt && (
        <p className="form-error">
          This lesson is cancelled. Restore it from the class page to make changes.
        </p>
      )}
    </>
  )
}

export default LessonHeader
