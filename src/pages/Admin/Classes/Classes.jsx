import { useClasses } from './useClasses.js'
import ClassCard from './ClassCard.jsx'
import { formatDate } from '../../../utils/format.js'

// Finished classes: only their name and a Restore button
function ArchivedClasses({ classes, busy, actions }) {
  return (
    <details className="section-gap">
      <summary className="details-summary">Archived classes ({classes.length})</summary>
      <div className="table-wrap section-gap-sm">
        <table className="table">
          <thead>
            <tr>
              <th>Class</th>
              <th>Lecturer</th>
              <th>Students</th>
              <th>Archived on</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {classes.map((cls) => (
              <tr key={cls._id} className="table__row--muted">
                <td>{cls.name}</td>
                <td>{cls.lecturer?.name ?? '-'}</td>
                <td>{cls.students.length}</td>
                <td>{formatDate(cls.archivedAt)}</td>
                <td className="table__actions">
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
                    className="btn btn--primary btn--small"
                    disabled={busy}
                    onClick={() => actions.restore(cls)}
                  >
                    Restore
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

// Create classes, assign a lecturer, add or remove students, archive finished classes
function Classes() {
  const {
    classes,
    archivedClasses,
    lecturers,
    students,
    loading,
    error,
    busy,
    newClass,
    handleNewChange,
    handleCreate,
    ...actions
  } = useClasses()

  return (
    <div className="panel">
      <form className="panel-form" onSubmit={handleCreate}>
        <h2>New class</h2>
        <div className="panel-form__row">
          <label className="field">
            <span>Class name</span>
            <input name="name" value={newClass.name} onChange={handleNewChange} required />
          </label>
          <label className="field">
            <span>Lecturer</span>
            <select name="lecturer" value={newClass.lecturer} onChange={handleNewChange}>
              <option value="">- Choose later -</option>
              {lecturers.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            Create
          </button>
        </div>
      </form>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="empty-note">Loading…</p>
      ) : classes.length === 0 ? (
        <p className="empty-note">No active classes. Create one above.</p>
      ) : (
        <div className="class-grid">
          {classes.map((cls) => (
            <ClassCard
              key={cls._id}
              cls={cls}
              lecturers={lecturers}
              students={students}
              busy={busy}
              actions={actions}
            />
          ))}
        </div>
      )}

      {!loading && archivedClasses.length > 0 && (
        <ArchivedClasses classes={archivedClasses} busy={busy} actions={actions} />
      )}
    </div>
  )
}

export default Classes
