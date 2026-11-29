import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth.js'

const PUBLIC_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact Us' },
]

const GUEST_ITEMS = [
  { to: '/login', label: 'Login' },
  { to: '/register', label: 'Register' },
]

// Extra links for each role, shown after Home
const ROLE_ITEMS = {
  admin: [{ to: '/admin', label: 'Admin' }],
  lecturer: [{ to: '/lecturer', label: 'My Classes' }],
  student: [{ to: '/student', label: 'My Studies' }],
}

export function useHeader() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  // Home, then Login/Register (only when logged out) or the role's area, then About/Contact
  const items = [
    PUBLIC_ITEMS[0],
    ...(user || loading ? [] : GUEST_ITEMS),
    ...(ROLE_ITEMS[user?.role] ?? []),
    ...PUBLIC_ITEMS.slice(1),
  ]

  function toggleMenu() {
    setMenuOpen((open) => !open)
  }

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

  return { user, items, menuOpen, toggleMenu, closeMenu, handleLogout }
}
