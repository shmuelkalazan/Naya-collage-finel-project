import { useClasses } from './useClasses.js'
import ClassCard from './ClassCard.jsx'

// Create classes, assign a lecturer, add or remove students
function Classes() {
  const {
    classes,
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
    <div className="admin-panel">
      <form className="admin-form" onSubmit={handleCreate}>
        <h2>New class</h2>
        <div className="admin-form__row">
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
        <p className="admin-empty">Loading…</p>
      ) : classes.length === 0 ? (
        <p className="admin-empty">No classes yet. Create the first one above.</p>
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
    </div>
  )
}

export default Classes
