import { Link } from 'react-router-dom'
import { useFetch } from '../../../hooks/useFetch.js'
import { formatRate, formatAverage, rateClass, averageClass } from '../../../utils/stats.js'

// Things the admin should do something about, each linking to the tab where they do it
function AttentionList({ attention }) {
  const items = [
    {
      count: attention.pendingRegistrations,
      text: (n) => `${n} ${n === 1 ? 'registration is' : 'registrations are'} waiting for approval`,
      to: '../registrations',
    },
    {
      count: attention.unhandledLeads,
      text: (n) => `${n} ${n === 1 ? 'lead has' : 'leads have'} not been handled`,
      to: '../leads',
    },
    {
      count: attention.classesWithoutLecturer,
      text: (n) => `${n} ${n === 1 ? 'class has' : 'classes have'} no lecturer`,
      to: '../classes',
    },
  ].filter((item) => item.count > 0)

  if (items.length === 0) {
    return <p className="form-success">All caught up - nothing needs your attention.</p>
  }

  return (
    <ul className="attention-list">
      {items.map((item) => (
        <li key={item.to}>
          <Link to={item.to}>{item.text(item.count)}</Link>
        </li>
      ))}
    </ul>
  )
}

// The admin's home: counts, what needs attention, and how each class is doing
function Overview() {
  const { data, loading, error } = useFetch('/admin/overview')

  if (loading) return <p className="empty-note">Loading…</p>
  if (error) return <p className="form-error">{error}</p>

  const { counts, attention, classes } = data

  return (
    <div className="panel">
      <div className="stats">
        <div className="stat">
          <span className="stat__value">{counts.students}</span>
          <span className="stat__label">Students</span>
        </div>
        <div className="stat">
          <span className="stat__value">{counts.lecturers}</span>
          <span className="stat__label">Lecturers</span>
        </div>
        <div className="stat">
          <span className="stat__value">{counts.classes}</span>
          <span className="stat__label">Active classes</span>
        </div>
        <div className="stat">
          <span className="stat__value">{counts.archivedClasses}</span>
          <span className="stat__label">Archived classes</span>
        </div>
        <div className="stat">
          <span className="stat__value">{counts.deactivated}</span>
          <span className="stat__label">Deactivated users</span>
        </div>
      </div>

      <h2>Needs attention</h2>
      <AttentionList attention={attention} />

      <h2 className="section-gap">Classes</h2>
      {classes.length === 0 ? (
        <p className="empty-note">No active classes yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Lecturer</th>
                <th className="table__num">Students</th>
                <th className="table__num">Lessons</th>
                <th className="table__num">Attendance</th>
                <th className="table__num">Average</th>
              </tr>
            </thead>
            <tbody>
              {classes.map((cls) => (
                <tr key={cls._id}>
                  <td>{cls.name}</td>
                  <td className={cls.lecturer ? undefined : 'text-warning'}>
                    {cls.lecturer?.name ?? 'No lecturer'}
                  </td>
                  <td className="table__num">{cls.studentCount}</td>
                  <td className="table__num">{cls.lessonCount}</td>
                  <td className={'table__num ' + (rateClass(cls.attendanceRate) ?? '')}>
                    {formatRate(cls.attendanceRate)}
                  </td>
                  <td className={'table__num ' + (averageClass(cls.average) ?? '')}>
                    {formatAverage(cls.average)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Overview
