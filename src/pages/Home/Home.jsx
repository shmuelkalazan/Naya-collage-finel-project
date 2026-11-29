import { Link } from 'react-router-dom'

function Home() {
  return (
    <section className="page">
      <div className="hero">
        <h1>Welcome to Naya College</h1>
        <p>
          Learn from experienced lecturers, build real projects and start your
          career in tech.
        </p>
        <div className="hero__actions">
          <Link to="/register" className="btn btn--primary">
            Register now
          </Link>
          <Link to="/about" className="btn btn--outline">
            Learn more
          </Link>
        </div>
      </div>

      <div className="cards">
        <article className="card">
          <h3>Courses</h3>
          <p>Hands-on programs in development, data and cyber security.</p>
        </article>
        <article className="card">
          <h3>Lecturers</h3>
          <p>Industry professionals who teach what they use every day.</p>
        </article>
        <article className="card">
          <h3>Career</h3>
          <p>Personal guidance from your first class to your first job.</p>
        </article>
      </div>
    </section>
  )
}

export default Home
