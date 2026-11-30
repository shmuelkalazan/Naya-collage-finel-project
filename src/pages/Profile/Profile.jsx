import { useProfile } from './useProfile.js'
import { ROLE_LABELS } from '../../utils/roles.js'
import { formatDate } from '../../utils/format.js'
import { MIN_PASSWORD_LENGTH } from '../../utils/validation.js'

// The logged-in user's own account: their details and a password change (every role)
function Profile() {
  const { user, details, passwords } = useProfile()

  return (
    <section className="page">
      <h1 className="page__title">My profile</h1>
      <p className="page__meta">
        {ROLE_LABELS[user.role]}
        {user.createdAt && ` · member since ${formatDate(user.createdAt)}`}
      </p>

      <div className="profile-grid">
        <form className="form-card" onSubmit={details.handleSubmit} noValidate>
          <h2>My details</h2>

          <label className="field">
            <span>Full name</span>
            <input
              name="name"
              value={details.values.name}
              onChange={details.handleChange}
              autoComplete="name"
              required
            />
          </label>

          <label className="field">
            <span>Email</span>
            <input type="email" value={user.email} readOnly disabled />
          </label>
          <p className="field-hint">You log in with your email, so only an admin can change it.</p>

          {details.error && <p className="form-error">{details.error}</p>}
          {details.success && <p className="form-success">{details.success}</p>}

          <button type="submit" className="btn btn--primary" disabled={details.busy}>
            {details.busy ? 'Saving…' : 'Save'}
          </button>
        </form>

        <form className="form-card" onSubmit={passwords.handleSubmit} noValidate>
          <h2>Change password</h2>

          <label className="field">
            <span>Current password</span>
            <input
              type="password"
              name="currentPassword"
              value={passwords.values.currentPassword}
              onChange={passwords.handleChange}
              autoComplete="current-password"
              required
            />
          </label>

          <label className="field">
            <span>New password</span>
            <input
              type="password"
              name="newPassword"
              value={passwords.values.newPassword}
              onChange={passwords.handleChange}
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              required
            />
          </label>

          <label className="field">
            <span>Confirm new password</span>
            <input
              type="password"
              name="confirmPassword"
              value={passwords.values.confirmPassword}
              onChange={passwords.handleChange}
              autoComplete="new-password"
              required
            />
          </label>
          <p className="field-hint">
            At least {MIN_PASSWORD_LENGTH} characters. Your other devices will be logged out.
          </p>

          {passwords.error && <p className="form-error">{passwords.error}</p>}
          {passwords.success && <p className="form-success">{passwords.success}</p>}

          <button type="submit" className="btn btn--primary" disabled={passwords.busy}>
            {passwords.busy ? 'Changing…' : 'Change password'}
          </button>
        </form>
      </div>
    </section>
  )
}

export default Profile
