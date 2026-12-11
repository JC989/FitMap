function SearchBar({ searchQuery, setSearchQuery, onLocate }) {
  return (
    <section className="hero" id="home">
      <div className="hero-container">

        <p className="hero-label">FITNESS WITHOUT LIMITS</p>

        <h1>Your city. Your gym.</h1>

        <p className="hero-description">
          Discover free outdoor gyms and fitness equipment
          near you.
        </p>

        <form
          className="search-bar"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            document.getElementById("explore")?.scrollIntoView({
              behavior: "smooth"
            });
          }}
        >
          <input
            type="search"
            placeholder="Search by gym, city or ZIP code"
            aria-label="Search outdoor gyms"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <button type="submit" className="search-button">
            Search
          </button>
        </form>

        <button
          type="button"
          className="location-button"
          onClick={onLocate}
        >
          Use my location
        </button>

      </div>
    </section>
  );
}

export default SearchBar;