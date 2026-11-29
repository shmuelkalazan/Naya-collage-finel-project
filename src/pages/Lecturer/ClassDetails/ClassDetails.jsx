import { Link, useParams } from 'react-router-dom'
import { useClassDetails } from './useClassDetails.js'
import { formatDay, weekday, today, LESSON_TYPE_LABELS } from '../../../utils/format.js'
import LessonStatus from '../../../components/LessonStatus/LessonStatus.jsx'
import { lessonRowClass } from '../../../components/LessonStatus/lessonRowClass.js'

// One class: schedule lessons/exams, open attendance and grades, see the students
function ClassDetails() {
  const { classId } = useParams()
  const {
    cls,
    lessons,
    loading,
    loadError,
    actionError,
    busy,
    form,
    formRef,
    editingId,
    handleChange,
    handleSubmit,
    startEdit,
    cancelEdit,
    cancelLesson,
    restoreLesson,
  } = useClassDetails(classId)

  const todayStr = today()
  const cancelledCount = lessons.filter((l) => l.cancelledAt).length

  return (
    <section className="page">
      <Link to="/lecturer" className="back-link">
        ← My classes
      </Link>

      {loadError && <p className="form-error">{loadError}</p>}

      {loading ? (
        <p className="empty-note">Loading…</p>
      ) : (
        cls && (
          <>
            <div className="page-head">
              <div>
                <h1 className="page__title">{cls.name}</h1>
                <p className="page__meta">
                  {cls.students.length} {cls.students.length === 1 ? 'student' : 'students'} ·{' '}
                  {lessons.length - cancelledCount} scheduled
                  {cancelledCount > 0 && ` · ${cancelledCount} cancelled`}
                </p>
              </div>
              <Link to="report" className="btn btn--outline">
                Attendance &amp; grades report
              </Link>
            </div>

            {/* ---------- Schedule ---------- */}
            <div className="panel">
              <form className="panel-form" onSubmit={handleSubmit} ref={formRef}>
                <h2>{editingId ? 'Edit' : 'Schedule a lesson or exam'}</h2>
                <div className="panel-form__row">
                  <label className="field field--wide">
                    <span>Title</span>
                    <input name="title" value={form.title} onChange={handleChange} required />
                  </label>
                  <label className="field field--narrow">
                    <span>Type</span>
                    <select name="type" value={form.type} onChange={handleChange}>
                      <option value="lesson">Lesson</option>
                      <option value="exam">Exam</option>
                    </select>
                  </label>
                  <label className="field field--narrow">
                    <span>Date</span>
                    <input
                      type="date"
                      name="date"
                      value={form.date}
                      onChange={handleChange}
                      required
                    />
                  </label>
                  <label className="field field--narrow">
                    <span>Start</span>
                    <input
                      type="time"
                      name="startTime"
                      value={form.startTime}
                      onChange={handleChange}
                      required
                    />
                  </label>
                  <label className="field field--narrow">
                    <span>End</span>
                    <input
                      type="time"
                      name="endTime"
                      value={form.endTime}
                      onChange={handleChange}
                      required
                    />
                  </label>
                  <button type="submit" className="btn btn--primary" disabled={busy}>
                    {editingId ? 'Save' : 'Add'}
                  </button>
                  {editingId && (
                    <button type="button" className="btn btn--outline" onClick={cancelEdit}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              {actionError && <p className="form-error">{actionError}</p>}

              <h2>Schedule</h2>
              {lessons.length === 0 ? (
                <p className="empty-note">Nothing scheduled yet. Add the first lesson above.</p>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Title</th>
                        <th>Type</th>
                        <th aria-label="Actions" />
                      </tr>
                    </thead>
                    <tbody>
                      {lessons.map((lesson) => (
                        <tr
                          key={lesson._id}
                          className={lessonRowClass(lesson, lesson.date < todayStr)}
                        >
                          <td className="lesson-when">
                            {weekday(lesson.date)} {formatDay(lesson.date)}
                          </td>
                          <td className="lesson-when">
                            {lesson.startTime}–{lesson.endTime}
                          </td>
                          <td>
                            <LessonStatus lesson={lesson} />
                          </td>
                          <td>
                            <span className={`badge badge--${lesson.type}`}>
                              {LESSON_TYPE_LABELS[lesson.type]}
                            </span>
                          </td>
                          <td className="table__actions">
                            {lesson.cancelledAt ? (
                              <button
                                type="button"
                                className="btn btn--outline btn--small"
                                disabled={busy}
                                onClick={() => restoreLesson(lesson)}
                              >
                                Restore
                              </button>
                            ) : (
                              <>
                                <Link
                                  to={`/lecturer/lessons/${lesson._id}/attendance`}
                                  className="btn btn--primary btn--small"
                                >
                                  Attendance
                                </Link>
                                {lesson.type === 'exam' && (
                                  <Link
                                    to={`/lecturer/lessons/${lesson._id}/grades`}
                                    className="btn btn--primary btn--small"
                                  >
                                    Grades
                                  </Link>
                                )}
                                <button
                                  type="button"
                                  className="btn btn--outline btn--small"
                                  disabled={busy}
                                  onClick={() => startEdit(lesson)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--danger btn--small"
                                  disabled={busy}
                                  onClick={() => cancelLesson(lesson)}
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* ---------- Students ---------- */}
            <div className="panel section-gap">
              <h2>Students</h2>
              {cls.students.length === 0 ? (
                <p className="empty-note">No students in this class yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cls.students.map((student) => (
                        <tr key={student._id}>
                          <td>{student.name}</td>
                          <td>
                            <a href={`mailto:${student.email}`}>{student.email}</a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )
      )}
    </section>
  )
}

export default ClassDetails
