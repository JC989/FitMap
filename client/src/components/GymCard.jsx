function GymCard({ gym, onSelect, isSelected }) {
  return (
    <article className={`gym-card ${isSelected ? "selected" : ""}`}>

      <div className="gym-card-image">
        {gym.photo_url ? (
          <img src={gym.photo_url} alt={gym.name} />
        ) : (
          <div className="gym-image-placeholder">
            Outdoor Fitness Area
          </div>
        )}

        {gym.is_featured && (
          <span className="featured-badge">Featured</span>
        )}
      </div>

      <div className="gym-card-content">

        <h3>{gym.name}</h3>

        <p className="gym-address">
          {gym.street_address}
        </p>

        <p className="gym-location">
          {gym.city}, {gym.state} {gym.zip_code}
        </p>

        <div className="gym-rating">
          <span className="rating-star">★</span>

          {gym.avg_rating != null ? (
            <span>
              {Number(gym.avg_rating).toFixed(1)}
              {" "}({gym.review_count ?? 0} reviews)
            </span>
          ) : (
            <span>No rating available</span>
          )}
        </div>

        <div className="gym-tags">
          <span className="free-tag">Free Access</span>

          {gym.wheelchair_accessible && (
            <span className="accessible-tag">
              Wheelchair Accessible
            </span>
          )}
        </div>

        <button
          type="button"
          className="view-gym-button"
          onClick={() => onSelect(gym)}
        >
          View on Map
        </button>

      </div>
    </article>
  );
}

export default GymCard;