import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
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
  const [menuOpen, setMenuOpen] = useState(false)

  // Home, then Login/Register (only when logged out), then About/Contact
  const items = [
    PUBLIC_ITEMS[0],
    ...(user || loading ? [] : GUEST_ITEMS),
    ...PUBLIC_ITEMS.slice(1),
  ]

  function closeMenu() {
    setMenuOpen(false)
  }

  function handleLogout() {
    closeMenu()
    logout()
    navigate('/')
  }

  // While the mobile sidebar is open: close it with Escape and stop the page from scrolling
  useEffect(() => {
    if (!menuOpen) return

    function onKeyDown(e) {
      if (e.key === 'Escape') setMenuOpen(false)
    }

    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [menuOpen])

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
            onClick={closeMenu}
          >
            <UserIcon />
          </Link>
          {user && <span className="header__username">Hi, {user.name}</span>}
        </div>

        <nav
          id="main-nav"
          className={'header__nav' + (menuOpen ? ' header__nav--open' : '')}
          aria-label="Main navigation"
        >
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={navClass}
              onClick={closeMenu}
            >
              {item.label}
            </NavLink>
          ))}
          {user && (
            <button type="button" className="header__link" onClick={handleLogout}>
              Logout
            </button>
          )}
        </nav>

        {/* Hamburger button: only visible on small screens */}
        <button
          type="button"
          className={'header__burger' + (menuOpen ? ' header__burger--open' : '')}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

        {/* empty column on the right so the nav stays centered (desktop only) */}
        <div className="header__spacer" aria-hidden="true" />
      </div>

      {/* Dark backdrop behind the mobile sidebar; clicking it closes the menu */}
      <div
        className={'header__backdrop' + (menuOpen ? ' header__backdrop--visible' : '')}
        onClick={closeMenu}
        aria-hidden="true"
      />
    </header>
  )
}

export default Header
