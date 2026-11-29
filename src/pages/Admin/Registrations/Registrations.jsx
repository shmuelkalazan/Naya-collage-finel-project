import { useRegistrations } from './useRegistrations.js'
import { formatDate } from '../formatDate.js'

// Approve or reject people who registered on the site (אישור נרשמים)
function Registrations() {
  const { users, loading, error, busy, approve, reject } = useRegistrations()

  return (
    <div className="admin-panel">
      <h2>Waiting for approval</h2>
      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="admin-empty">Loading…</p>
      ) : users.length === 0 ? (
        <p className="admin-empty">No registrations waiting for approval.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Registered</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td className="table__actions">
                    <button
                      type="button"
                      className="btn btn--primary btn--small"
                      disabled={busy}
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
