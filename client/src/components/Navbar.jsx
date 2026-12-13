
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { MapPin, ArrowUpRight, Menu, X } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import './Navbar.css'

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  const navigate = useNavigate()

  const {
    user,
    loading,
    isAuthenticated,
    logout,
    hasRole,
  } = useAuth()

  const closeMenu = () => setMenuOpen(false)

  async function handleLogout() {
    if (loggingOut) return

    setLoggingOut(true)
    setLogoutError('')

    try {
      await logout()
      closeMenu()
      navigate('/', { replace: true })
    } catch {
      setLogoutError('Unable to sign out. Please try again.')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <header className="navbar">
      <div className="navbar-container">

        <Link to="/" className="navbar-logo" onClick={closeMenu}>
          <MapPin size={27} strokeWidth={2.5} />
          <span>FitMap</span>
        </Link>

        <nav
          className={`navbar-links ${menuOpen ? 'is-open' : ''}`}
          aria-label="Main navigation"
        >
          <NavLink to="/" end onClick={closeMenu}>
            Home
          </NavLink>

          <NavLink to="/explore" onClick={closeMenu}>
            Explore Gyms
          </NavLink>

          <NavLink to="/about" onClick={closeMenu}>
            About
          </NavLink>

          {!loading && hasRole('municipal_admin', 'developer') && (
            <NavLink
              to="/municipal"
              className="navbar-admin"
              onClick={closeMenu}
            >
              Municipal Portal
              <ArrowUpRight size={16} />
            </NavLink>
          )}

          {!loading && hasRole('developer') && (
            <NavLink
              to="/admin"
              className="navbar-admin"
              onClick={closeMenu}
            >
              Admin Portal
              <ArrowUpRight size={16} />
            </NavLink>
          )}

          {!loading && !isAuthenticated && (
            <NavLink
              to="/login"
              className="navbar-admin"
              onClick={closeMenu}
            >
              Sign In
              <ArrowUpRight size={16} />
            </NavLink>
          )}

          {!loading && isAuthenticated && (
            <>
              <span>Hi, {user.username}</span>

              <button
                type="button"
                className="navbar-admin"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                {loggingOut ? 'Signing out...' : 'Sign Out'}
              </button>
            </>
          )}

          {logoutError && (
            <span role="alert">{logoutError}</span>
          )}
        </nav>

        <button
          className="mobile-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={25} /> : <Menu size={25} />}
        </button>

      </div>
    </header>
  )
}

export default Navbar
