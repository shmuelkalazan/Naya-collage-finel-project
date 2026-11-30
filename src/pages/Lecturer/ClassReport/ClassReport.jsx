import { Link, useParams } from 'react-router-dom'
import { useFetch } from '../../../hooks/useFetch.js'
import {
  LOW_ATTENDANCE,
  PASSING_GRADE,
  formatRate,
  formatAverage,
  rateClass,
  averageClass,
} from '../../../utils/stats.js'

// Attendance and exam average of every student in one of the lecturer's classes
function ClassReport() {
  const { classId } = useParams()
  const { data, loading, error } = useFetch(`/lecturer/classes/${classId}/report`)

  const backLink = (
    <Link to={`/lecturer/classes/${classId}`} className="back-link">
      ← Back to the class
    </Link>
  )

  if (loading) return <p className="empty-note">Loading…</p>
  if (error) {
    return (
      <section className="page">
        {backLink}
        <p className="form-error">{error}</p>
      </section>
    )
  }

  const { class: cls, lessonCount, examCount, summary, students } = data
  const needAttention = students.filter(
    (s) => rateClass(s.attendanceRate) || averageClass(s.average)
  ).length

  return (
    <section className="page">
      {backLink}
      <h1 className="page__title">{cls.name}: report</h1>
      <p className="page__meta">
        {lessonCount} {lessonCount === 1 ? 'lesson' : 'lessons'} held or scheduled, {examCount}{' '}
        {examCount === 1 ? 'exam' : 'exams'}. Cancelled lessons are not counted.
      </p>

      <div className="panel">
        <div className="stats">
          <div className="stat">
            <span className={'stat__value ' + (rateClass(summary.attendanceRate) ?? '')}>
              {formatRate(summary.attendanceRate)}
            </span>
            <span className="stat__label">Class attendance</span>
          </div>
          <div className="stat">
            <span className={'stat__value ' + (averageClass(summary.average) ?? '')}>
              {formatAverage(summary.average)}
            </span>
            <span className="stat__label">Class average</span>
          </div>
          <div className="stat">
            <span className="stat__value">{students.length}</span>
            <span className="stat__label">Students</span>
          </div>
          <div className="stat">
            <span className={'stat__value ' + (needAttention ? 'text-warning' : '')}>
              {needAttention}
            </span>
            <span className="stat__label">Need attention</span>
          </div>
        </div>

        {students.length === 0 ? (
          <p className="empty-note">There are no students in this class.</p>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th className="table__num">Present</th>
                    <th className="table__num">Late</th>
                    <th className="table__num">Absent</th>
                    <th className="table__num">Attendance</th>
                    <th className="table__num">Exams</th>
                    <th className="table__num">Average</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s._id}>
                      <td>
                        {s.name}
                        <span className="lesson-note">{s.email}</span>
                      </td>
                      <td className="table__num">{s.present}</td>
                      <td className="table__num">{s.late}</td>
                      <td className="table__num">{s.absent}</td>
                      <td className={'table__num ' + (rateClass(s.attendanceRate) ?? '')}>
                        <strong>{formatRate(s.attendanceRate)}</strong>
                      </td>
                      <td className="table__num">
                        {s.examsGraded}/{examCount}
                      </td>
                      <td className={'table__num ' + (averageClass(s.average) ?? '')}>
                        <strong>{formatAverage(s.average)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="field-hint section-gap-sm">
              Late counts as attending. Shown in red: attendance under {LOW_ATTENDANCE}% or an
              average under {PASSING_GRADE}.
            </p>
          </>
        )}
      </div>
    </section>
  )
}

export default ClassReport
