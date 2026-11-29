import { useUsers } from './useUsers.js'

const ROLE_TABS = [
  { value: 'student', label: 'Students' },
  { value: 'lecturer', label: 'Lecturers' },
]

// Add, edit and delete students and lecturers
function Users() {
  const {
    role,
    changeRole,
    users,
    loading,
    error,
    busy,
    newUser,
    handleNewChange,
    handleCreate,
    editingId,
    editForm,
    startEdit,
    cancelEdit,
    handleEditChange,
    saveEdit,
    remove,
  } = useUsers()

  const roleLabel = role === 'student' ? 'student' : 'lecturer'

  return (
    <div className="panel">
      <div className="segmented" role="group" aria-label="Show">
        {ROLE_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            className={'segmented__btn' + (role === tab.value ? ' segmented__btn--active' : '')}
            aria-pressed={role === tab.value}
            onClick={() => changeRole(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <form className="panel-form" onSubmit={handleCreate}>
        <h2>Add a {roleLabel}</h2>
        <div className="panel-form__row">
          <label className="field">
            <span>Name</span>
            <input name="name" value={newUser.name} onChange={handleNewChange} required />
          </label>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              value={newUser.email}
              onChange={handleNewChange}
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              value={newUser.password}
              onChange={handleNewChange}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            Add
          </button>
        </div>
      </form>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="empty-note">Loading…</p>
      ) : users.length === 0 ? (
        <p className="empty-note">No {roleLabel}s yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {users.map((user) =>
                editingId === user._id ? (
                  <tr key={user._id}>
                    <td>
                      <input
                        className="table__input"
                        name="name"
                        value={editForm.name}
                        onChange={handleEditChange}
                        aria-label="Name"
                      />
                    </td>
                    <td>
                      <input
                        className="table__input"
                        type="email"
                        name="email"
                        value={editForm.email}
                        onChange={handleEditChange}
                        aria-label="Email"
                      />
                      <input
                        className="table__input"
                        type="password"
                        name="password"
                        value={editForm.password}
                        onChange={handleEditChange}
                        placeholder="New password (optional)"
                        autoComplete="new-password"
                        aria-label="New password"
                      />
                    </td>
                    <td className="table__actions">
                      <button
                        type="button"
                        className="btn btn--primary btn--small"
                        disabled={busy}
                        onClick={saveEdit}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="btn btn--outline btn--small"
                        onClick={cancelEdit}
                      >
                        Cancel
                      </button>
                    </td>
                  </tr>
                ) : (
                  <tr key={user._id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td className="table__actions">
                      <button
                        type="button"
                        className="btn btn--outline btn--small"
                        disabled={busy}
                        onClick={() => startEdit(user)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn--danger btn--small"
                        disabled={busy}
                        onClick={() => remove(user)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Users
