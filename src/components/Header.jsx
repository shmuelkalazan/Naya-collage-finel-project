import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import './Header.css'

const PUBLIC_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact Us' },
]

const GUEST_ITEMS = [
  { to: '/login', label: 'Login' },
  { to: '/register', label: 'Register' },
]

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <circle cx="12" cy="8" r="4" fill="currentColor" />
      <path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" fill="currentColor" />
    </svg>
  )
}

function navClass({ isActive }) {
  return 'header__link' + (isActive ? ' header__link--active' : '')
}

function Header() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  // Home, then Login/Register (only when logged out), then About/Contact
  const items = [
    PUBLIC_ITEMS[0],
    ...(user || loading ? [] : GUEST_ITEMS),
    ...PUBLIC_ITEMS.slice(1),
  ]

  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <header className="header">
      <div className="header__inner">
        <div className="header__account">
          {/* TODO: point this to a profile page once one exists */}
          <Link
            to={user ? '/' : '/login'}
            className="header__user"
            aria-label={user ? `Logged in as ${user.name}` : 'Login'}
            title={user ? user.name : 'Login'}
          >
            <UserIcon />
          </Link>
          {user && <span className="header__username">Hi, {user.name}</span>}
        </div>

        <nav className="header__nav" aria-label="Main navigation">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navClass}>
              {item.label}
            </NavLink>
          ))}
          {user && (
            <button type="button" className="header__link" onClick={handleLogout}>
              Logout
            </button>
          )}
        </nav>

        {/* empty column on the right so the nav stays centered */}
        <div className="header__spacer" aria-hidden="true" />
      </div>
    </header>
  )
}

export default Header
