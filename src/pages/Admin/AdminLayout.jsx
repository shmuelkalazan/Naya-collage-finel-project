import { NavLink, Outlet } from 'react-router-dom'
import './Admin.css'

const TABS = [
  { to: 'registrations', label: 'Registrations' },
  { to: 'users', label: 'Students & Lecturers' },
  { to: 'classes', label: 'Classes' },
  { to: 'leads', label: 'Leads' },
]

function tabClass({ isActive }) {
  return 'admin-tabs__link' + (isActive ? ' admin-tabs__link--active' : '')
}

// Shared frame for all admin pages: title + tabs, the chosen page shows below
function AdminLayout() {
  return (
    <section className="page">
      <h1 className="page__title">Admin</h1>

      <nav className="admin-tabs" aria-label="Admin sections">
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} className={tabClass}>
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </section>
  )
}

export default AdminLayout
