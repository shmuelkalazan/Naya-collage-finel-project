import { Link, NavLink } from 'react-router-dom'
import { useHeader } from './useHeader.js'
import { dashboardPath } from '../../utils/roles.js'
import './Header.css'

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
  const { user, items, menuOpen, toggleMenu, closeMenu, handleLogout } = useHeader()

  return (
    <header className="header">
      <div className="header__inner">
        <div className="header__account">
          {/* Logged in: the user's dashboard. TODO: a profile page once one exists */}
          <Link
            to={user ? dashboardPath(user.role) : '/login'}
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
          onClick={toggleMenu}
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
