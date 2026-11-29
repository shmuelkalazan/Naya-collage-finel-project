import { useFetch } from '../../../hooks/useFetch.js'
import { ATTENDANCE_LABELS } from '../../../utils/format.js'
import { DateCell, TypeBadge } from '../LessonCells.jsx'

// The student's attendance in every lesson the lecturer marked
function MyAttendance() {
  const { data, loading, error } = useFetch('/student/attendance')
  const records = data?.attendance ?? []

  if (loading) return <p className="empty-note">Loading…</p>
  if (error) return <p className="form-error">{error}</p>

  if (records.length === 0) {
    return <p className="empty-note">No attendance has been recorded yet.</p>
  }

  const counts = { present: 0, late: 0, absent: 0 }
  for (const r of records) counts[r.status] += 1
  // Arriving late still counts as attending
  const rate = Math.round(((counts.present + counts.late) / records.length) * 100)

  return (
    <div className="panel">
      <div className="stats">
        <div className="stat">
          <span className="stat__value">{rate}%</span>
          <span className="stat__label">Attendance</span>
        </div>
        <div className="stat">
          <span className="stat__value">{counts.present}</span>
          <span className="stat__label">Present</span>
        </div>
        <div className="stat">
          <span className="stat__value">{counts.late}</span>
          <span className="stat__label">Late</span>
        </div>
        <div className="stat">
          <span className="stat__value">{counts.absent}</span>
          <span className="stat__label">Absent</span>
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Class</th>
              <th>Lesson</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record._id}>
                <DateCell lesson={record.lesson} />
                <td>{record.lesson.class.name}</td>
                <td>
                  {record.lesson.title}
                  {record.lesson.type === 'exam' && (
                    <>
                      {' '}
                      <TypeBadge type="exam" />
                    </>
                  )}
                </td>
                <td>
                  <span className={`badge badge--${record.status}`}>
                    {ATTENDANCE_LABELS[record.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default MyAttendance
