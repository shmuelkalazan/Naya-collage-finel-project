import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <section className="page page--narrow page--center">
      <h1 className="page__title">404</h1>
      <p className="page__lead">Sorry, this page doesn&apos;t exist.</p>
      <Link to="/" className="btn btn--primary">
        Back to Home
      </Link>
    </section>
  )
}

export default NotFound
