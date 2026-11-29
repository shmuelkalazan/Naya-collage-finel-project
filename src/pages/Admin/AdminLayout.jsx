import TabsLayout from '../../components/TabsLayout/TabsLayout.jsx'
import './Admin.css'

const TABS = [
  { to: 'overview', label: 'Overview' },
  { to: 'registrations', label: 'Registrations' },
  { to: 'users', label: 'Students & Lecturers' },
  { to: 'classes', label: 'Classes' },
  { to: 'leads', label: 'Leads' },
]

// Shared frame for all admin pages: title + tabs, the chosen page shows below
function AdminLayout() {
  return <TabsLayout title="Admin" tabs={TABS} />
}

export default AdminLayout
