function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-container">

        <a href="#home" className="navbar-logo">
          Fit<span>Map</span>
        </a>

        <nav className="navbar-links" aria-label="Main navigation">
          <a href="#home">Home</a>
          <a href="#explore">Explore Gyms</a>
          <a href="#about">About</a>
        </nav>

        <div className="navbar-actions">
          <button className="login-button" type="button">
            Log In
          </button>

          <button className="signup-button" type="button">
            Sign Up
          </button>
        </div>

      </div>
    </header>
  );
}

export default Navbar;