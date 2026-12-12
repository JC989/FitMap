
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { MapPin, ArrowUpRight, Menu, X } from 'lucide-react'
import './Navbar.css'

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)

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

          <NavLink
            to="/municipal"
            className="navbar-admin"
            onClick={closeMenu}
          >
            Municipal Portal
            <ArrowUpRight size={16} />
          </NavLink>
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
