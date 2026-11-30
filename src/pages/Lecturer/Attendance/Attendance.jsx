import { Link, useParams } from 'react-router-dom'
import { useAttendance } from './useAttendance.js'
import LessonHeader from '../LessonHeader.jsx'
import { ATTENDANCE_LABELS } from '../../../utils/format.js'

const STATUSES = ['present', 'late', 'absent']

// Take attendance (נוכחות) for one lesson
function Attendance() {
  const { lessonId } = useParams()
  const {
    lesson,
    students,
    loading,
    loadError,
    saveError,
    busy,
    unsaved,
    saved,
    counts,
    statusOf,
    setStatus,
    markAll,
    save,
  } = useAttendance(lessonId)

  if (loading) return <p className="empty-note">Loading…</p>

  if (loadError) {
    return (
      <section className="page">
        <Link to="/lecturer" className="back-link">
          ← My classes
        </Link>
        <p className="form-error">{loadError}</p>
      </section>
    )
  }

  return (
    <section className="page">
      <LessonHeader lesson={lesson} title="Attendance" />

      {students.length === 0 ? (
        <p className="empty-note">There are no students in this class.</p>
      ) : (
        <div className="panel">
          <div className="save-bar">
            <button
              type="button"
              className="btn btn--outline btn--small"
              onClick={() => markAll('present')}
            >
              Mark everyone present
            </button>
            <span>
              Present {counts.present} · Late {counts.late} · Absent {counts.absent}
              {counts.unmarked > 0 && ` · Not marked ${counts.unmarked}`}
            </span>
          </div>

          <div className="table-wrap section-gap-sm">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student._id}>
                    <td>{student.name}</td>
                    <td>
                      <div
                        className="choice-group"
                        role="radiogroup"
                        aria-label={`Attendance of ${student.name}`}
                      >
                        {STATUSES.map((status) => (
                          <label key={status} className={`choice choice--${status}`}>
                            <input
                              type="radio"
                              name={`attendance-${student._id}`}
                              value={status}
                              checked={statusOf(student) === status}
                              onChange={() => setStatus(student._id, status)}
                            />
                            <span>{ATTENDANCE_LABELS[status]}</span>
                          </label>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="save-bar">
            <button
              type="button"
              className="btn btn--primary"
              disabled={busy || !unsaved}
              onClick={save}
            >
              {busy ? 'Saving…' : 'Save attendance'}
            </button>
            {unsaved && <span className="save-bar__note">Unsaved changes</span>}
            {saved && !unsaved && <p className="form-success">Attendance saved.</p>}
            {saveError && <p className="form-error">{saveError}</p>}
          </div>
        </div>
      )}
    </section>
  )
}

export default Attendance
