import { Link } from 'react-router-dom'
import { useLogin } from './useLogin.js'

function Login() {
  const { form, error, submitting, redirected, handleChange, handleSubmit } = useLogin()

  return (
    <section className="page page--narrow">
      <div className="form-card">
        <h1>Login</h1>
        <p className="form-card__subtitle">
          {redirected ? 'Please log in to continue.' : 'Welcome back! Please sign in.'}
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              autoComplete="current-password"
              required
            />
          </label>

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
            {submitting ? 'Logging in…' : 'Login'}
          </button>
        </form>

        <p className="form-card__footer">
          Don&apos;t have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </section>
  )
}

export default Login
