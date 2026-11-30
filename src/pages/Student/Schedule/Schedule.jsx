import { useFetch } from '../../../hooks/useFetch.js'
import { today } from '../../../utils/format.js'
import { DateCell, TimeCell, TypeBadge } from '../LessonCells.jsx'
import LessonStatus from '../../../components/LessonStatus/LessonStatus.jsx'
import { lessonRowClass } from '../../../components/LessonStatus/lessonRowClass.js'

function LessonsTable({ lessons, muted }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Time</th>
            <th>Class</th>
            <th>Title</th>
            <th>Type</th>
          </tr>
        </thead>
        <tbody>
          {lessons.map((lesson) => (
            <tr key={lesson._id} className={lessonRowClass(lesson, muted)}>
              <DateCell lesson={lesson} />
              <TimeCell lesson={lesson} />
              <td>{lesson.class.name}</td>
              <td>
                <LessonStatus lesson={lesson} />
              </td>
              <td>
                <TypeBadge type={lesson.type} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// The student's lessons and exams: what's coming up, and what already happened
function Schedule() {
  const { data, loading, error } = useFetch('/student/lessons')
  const lessons = data?.lessons ?? []

  const todayStr = today()
  const upcoming = lessons.filter((l) => l.date >= todayStr)
  // Most recent first
  const past = lessons.filter((l) => l.date < todayStr).reverse()

  if (loading) return <p className="empty-note">Loading…</p>
  if (error) return <p className="form-error">{error}</p>

  if (lessons.length === 0) {
    return (
      <p className="empty-note">
        Nothing scheduled yet. Lessons will show up here once you are added to a class.
      </p>
    )
  }

  return (
    <div className="panel">
      <h2>Coming up</h2>
      {upcoming.length === 0 ? (
        <p className="empty-note">No upcoming lessons.</p>
      ) : (
        <LessonsTable lessons={upcoming} />
      )}

      {past.length > 0 && (
        <details className="section-gap">
          <summary className="details-summary">Past lessons ({past.length})</summary>
          <div className="section-gap-sm">
            <LessonsTable lessons={past} muted />
          </div>
        </details>
      )}
    </div>
  )
}

export default Schedule
