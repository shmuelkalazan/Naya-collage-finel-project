import { useRegistrations } from './useRegistrations.js'
import { formatDate } from '../../../utils/format.js'

// Approve or reject people who registered on the site (אישור נרשמים)
function Registrations() {
  const { users, loading, error, busy, roles, setRole, approve, reject } = useRegistrations()

  return (
    <div className="panel">
      <h2>Waiting for approval</h2>
      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="empty-note">Loading…</p>
      ) : users.length === 0 ? (
        <p className="empty-note">No registrations waiting for approval.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Registered</th>
                <th>Role</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td>
                    <select
                      className="table__input"
                      value={roles[user._id] ?? ''}
                      disabled={busy}
                      onChange={(e) => setRole(user, e.target.value)}
                      aria-label={`Role for ${user.name}`}
                    >
                      <option value="">- Choose role -</option>
                      <option value="student">Student</option>
                      <option value="lecturer">Lecturer</option>
                    </select>
                  </td>
                  <td className="table__actions">
                    <button
                      type="button"
                      className="btn btn--primary btn--small"
                      disabled={busy || !roles[user._id]}
                      title={roles[user._id] ? undefined : 'Choose a role first'}
                      onClick={() => approve(user)}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn--danger btn--small"
                      disabled={busy}
                      onClick={() => reject(user)}
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Registrations
