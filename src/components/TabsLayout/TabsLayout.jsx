import { NavLink, Outlet } from 'react-router-dom'

function tabClass({ isActive }) {
  return 'tabs__link' + (isActive ? ' tabs__link--active' : '')
}

// A page title with a row of tabs; the chosen tab's page shows below.
//   <TabsLayout title="Admin" tabs={[{ to: 'users', label: 'Users' }]} />
// Each tab is a nested route of the layout's route.
function TabsLayout({ title, subtitle, tabs, label }) {
  return (
    <section className="page">
      <h1 className="page__title">{title}</h1>
      {subtitle && <p className="page__meta">{subtitle}</p>}

      <nav className="tabs" aria-label={label ?? `${title} sections`}>
        {tabs.map((tab) => (
          <NavLink key={tab.to} to={tab.to} className={tabClass}>
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </section>
  )
}

export default TabsLayout
