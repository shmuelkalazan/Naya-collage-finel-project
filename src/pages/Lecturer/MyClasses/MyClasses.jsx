import { Link } from 'react-router-dom'
import { useFetch } from '../../../hooks/useFetch.js'

// The lecturer's home: the classes they teach
function MyClasses() {
  const { data, loading, error } = useFetch('/lecturer/classes')
  const classes = data?.classes ?? []

  return (
    <section className="page">
      <h1 className="page__title">My classes</h1>
      <p className="page__meta">Choose a class to schedule lessons, take attendance and give grades.</p>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="empty-note">Loading…</p>
      ) : classes.length === 0 ? (
        <p className="empty-note">
          You don&apos;t teach any class yet. An admin can assign you to a class.
        </p>
      ) : (
        <div className="cards">
          {classes.map((cls) => (
            <Link key={cls._id} to={`classes/${cls._id}`} className="card link-card">
              <h3>{cls.name}</h3>
              <p>
                {cls.studentCount} {cls.studentCount === 1 ? 'student' : 'students'}
              </p>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}

export default MyClasses
