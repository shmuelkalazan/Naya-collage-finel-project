import { useFetch } from '../../../hooks/useFetch.js'
import { DateCell } from '../LessonCells.jsx'

// Rounded to one decimal: 87.25 -> 87.3
function average(numbers) {
  if (numbers.length === 0) return null
  const sum = numbers.reduce((total, n) => total + n, 0)
  return Math.round((sum / numbers.length) * 10) / 10
}

// The student's exam grades
function MyGrades() {
  const { data, loading, error } = useFetch('/student/grades')
  const grades = data?.grades ?? []

  if (loading) return <p className="empty-note">Loading…</p>
  if (error) return <p className="form-error">{error}</p>

  if (grades.length === 0) {
    return <p className="empty-note">No grades yet.</p>
  }

  return (
    <div className="panel">
      <div className="stats">
        <div className="stat">
          <span className="stat__value">{average(grades.map((g) => g.score))}</span>
          <span className="stat__label">Average</span>
        </div>
        <div className="stat">
          <span className="stat__value">{grades.length}</span>
          <span className="stat__label">{grades.length === 1 ? 'Exam' : 'Exams'}</span>
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Class</th>
              <th>Exam</th>
              <th className="table__num">Score</th>
            </tr>
          </thead>
          <tbody>
            {grades.map((grade) => (
              <tr key={grade._id}>
                <DateCell lesson={grade.lesson} />
                <td>{grade.lesson.class.name}</td>
                <td>{grade.lesson.title}</td>
                <td className="table__num">
                  <strong>{grade.score}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default MyGrades
