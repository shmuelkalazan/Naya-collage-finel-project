import { useLeads } from './useLeads.js'
import { formatDate } from '../formatDate.js'

// Messages sent through the Contact Us form (מתעניינים)
function Leads() {
  const { leads, loading, error, busy, toggleHandled, remove } = useLeads()

  return (
    <div className="admin-panel">
      <h2>Leads from the Contact Us form</h2>
      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="admin-empty">Loading…</p>
      ) : leads.length === 0 ? (
        <p className="admin-empty">No messages yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Handled</th>
                <th>Name</th>
                <th>Email</th>
                <th>Message</th>
                <th>Date</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead._id} className={lead.handled ? 'table__row--muted' : undefined}>
                  <td>
                    <input
                      type="checkbox"
                      checked={lead.handled}
                      disabled={busy}
                      onChange={() => toggleHandled(lead)}
                      aria-label={`Mark message from ${lead.name} as handled`}
                    />
                  </td>
                  <td>{lead.name}</td>
                  <td>
                    <a href={`mailto:${lead.email}`}>{lead.email}</a>
                  </td>
                  <td className="table__message">{lead.message}</td>
                  <td>{formatDate(lead.createdAt)}</td>
                  <td className="table__actions">
                    <button
                      type="button"
                      className="btn btn--danger btn--small"
                      disabled={busy}
                      onClick={() => remove(lead)}
                    >
                      Delete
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

export default Leads
