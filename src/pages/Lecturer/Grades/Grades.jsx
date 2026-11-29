import { Link, useParams } from 'react-router-dom'
import { useGrades } from './useGrades.js'
import LessonHeader from '../LessonHeader.jsx'

// Give grades (ציונים) for one exam
function Grades() {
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
    gradedCount,
    average,
    valueOf,
    setScore,
    save,
  } = useGrades(lessonId)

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

  function handleSubmit(e) {
    e.preventDefault()
    save()
  }

  return (
    <section className="page">
      <LessonHeader lesson={lesson} title="Grades" />

      {students.length === 0 ? (
        <p className="empty-note">There are no students in this class.</p>
      ) : (
        <form className="panel" onSubmit={handleSubmit} noValidate>
          <p>
            Graded {gradedCount} of {students.length}
            {average !== null && ` · Average ${average}`}
          </p>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Score (0–100)</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student._id}>
                    <td>{student.name}</td>
                    <td>
                      <input
                        className="score-input"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max="100"
                        step="any"
                        value={valueOf(student)}
                        onChange={(e) => setScore(student._id, e.target.value)}
                        aria-label={`Score of ${student.name}`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="save-bar">
            <button type="submit" className="btn btn--primary" disabled={busy || !unsaved}>
              {busy ? 'Saving…' : 'Save grades'}
            </button>
            {unsaved && <span className="save-bar__note">Unsaved changes</span>}
            {saved && !unsaved && <p className="form-success">Grades saved.</p>}
            {saveError && <p className="form-error">{saveError}</p>}
          </div>
          <p className="empty-note">Leave a score empty to remove that student&apos;s grade.</p>
        </form>
      )}
    </section>
  )
}

export default Grades
