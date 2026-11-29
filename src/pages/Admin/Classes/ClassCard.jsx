import { useState } from 'react'

// One class: its lecturer, its students, and controls to change them
function ClassCard({ cls, lecturers, students, busy, actions }) {
  const [studentToAdd, setStudentToAdd] = useState('')

  // Only offer students who aren't in this class yet
  const inClass = new Set(cls.students.map((s) => s._id))
  const available = students.filter((s) => !inClass.has(s._id))

  // A deactivated lecturer isn't in the list of active lecturers,
  // so add them as an extra option to keep the select showing who it is
  const lecturerInactive = cls.lecturer && cls.lecturer.status !== 'active'

  async function handleAdd(e) {
    e.preventDefault()
    if (!studentToAdd) return
    const ok = await actions.addStudent(cls, studentToAdd)
    if (ok) setStudentToAdd('')
  }

  return (
    <article className="card class-card">
      <div className="class-card__head">
        <h3>{cls.name}</h3>
        <div className="table__actions">
          <button
            type="button"
            className="btn btn--outline btn--small"
            disabled={busy}
            onClick={() => actions.rename(cls)}
          >
            Rename
          </button>
          <button
            type="button"
            className="btn btn--outline btn--small"
            disabled={busy}
            onClick={() => actions.archive(cls)}
          >
            Archive
          </button>
          <button
            type="button"
            className="btn btn--danger btn--small"
            disabled={busy}
            title="Only possible while the class has no lessons"
            onClick={() => actions.removeClass(cls)}
          >
            Delete
          </button>
        </div>
      </div>

      <label className="field">
        <span>Lecturer</span>
        <select
          value={cls.lecturer?._id ?? ''}
          disabled={busy}
          onChange={(e) => actions.setLecturer(cls, e.target.value)}
        >
          <option value="">- No lecturer -</option>
          {lecturerInactive && (
            <option value={cls.lecturer._id} disabled>
              {cls.lecturer.name} (deactivated)
            </option>
          )}
          {lecturers.map((l) => (
            <option key={l._id} value={l._id}>
              {l.name}
            </option>
          ))}
        </select>
      </label>

      <p className="class-card__label">Students ({cls.students.length})</p>
      {cls.students.length === 0 ? (
        <p className="empty-note">No students in this class yet.</p>
      ) : (
        <ul className="class-card__students">
          {cls.students.map((student) => (
            <li key={student._id}>
              <span>
                {student.name}
                {student.status !== 'active' && (
                  <>
                    {' '}
                    <span className="badge badge--edited" title="Hidden from the lecturer until reactivated">
                      Deactivated
                    </span>
                  </>
                )}
              </span>
              <button
                type="button"
                className="link-btn"
                disabled={busy}
                onClick={() => actions.removeStudent(cls, student)}
                aria-label={`Remove ${student.name} from ${cls.name}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <form className="class-card__add" onSubmit={handleAdd}>
        <select
          value={studentToAdd}
          onChange={(e) => setStudentToAdd(e.target.value)}
          aria-label={`Student to add to ${cls.name}`}
        >
          <option value="">Choose a student…</option>
          {available.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name} ({s.email})
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="btn btn--primary btn--small"
          disabled={busy || !studentToAdd}
        >
          Add
        </button>
      </form>
    </article>
  )
}

export default ClassCard
