
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  MapPin,
  Star,
  Accessibility,
  Dumbbell,
  ArrowRight,
  LocateFixed,
} from 'lucide-react'

import { getGymImage } from '../utils/gymImages'
import './GymCard.css'

function GymCard({ gym, selected = false, onSelect }) {
  const [failedPhoto, setFailedPhoto] = useState(null)

  // Use the database photo when available,
  // otherwise use the local gym illustration.
  const localImage = getGymImage(gym.gym_id)
  const photoUrl = gym.photo_url || localImage
  const isIllustration = !gym.photo_url && Boolean(localImage)

  // Display city, state and ZIP code
  const location = [
    [gym.city, gym.state].filter(Boolean).join(', '),
    gym.zip_code,
  ]
    .filter(Boolean)
    .join(' ')

  const reviewCount = Number(gym.review_count || 0)

  return (
    <article
      className={`gym-card ${selected ? 'selected' : ''}`}
    >
      <div className="gym-card-image">
        {photoUrl && failedPhoto !== photoUrl ? (
          <>
            <img
              src={photoUrl}
              alt={
                isIllustration
                  ? `AI-generated illustration of ${gym.name}`
                  : gym.name
              }
              loading="lazy"
              onError={() => setFailedPhoto(photoUrl)}
            />

            {isIllustration && (
              <span className="gym-image-credit">
                AI-generated illustration
              </span>
            )}
          </>
        ) : (
          <div className="gym-card-placeholder">
            <Dumbbell size={48} strokeWidth={1.3} />
          </div>
        )}

        {gym.is_featured && (
          <span className="gym-featured-label">
            Featured
          </span>
        )}
      </div>

      <div className="gym-card-content">
        <h3>{gym.name}</h3>

        <div className="gym-card-location">
          <MapPin size={15} />
          <span>{location || 'Location unavailable'}</span>
        </div>

        {gym.street_address && (
          <p className="gym-card-address">
            {gym.street_address}
          </p>
        )}

        <div className="gym-card-rating">
          <Star size={17} />

          {gym.avg_rating != null ? (
            <>
              <strong>
                {Number(gym.avg_rating).toFixed(1)}
              </strong>

              <span>
                ({reviewCount}{' '}
                {reviewCount === 1 ? 'review' : 'reviews'})
              </span>
            </>
          ) : (
            <span>No reviews yet</span>
          )}
        </div>

        <div className="gym-card-free-access">
          Free Access
        </div>

        {gym.wheelchair_accessible && (
          <div className="gym-card-accessibility">
            <Accessibility size={17} />
            <span>Wheelchair accessible</span>
          </div>
        )}

        {gym.distance_km != null && (
          <p className="gym-card-distance">
            {Number(gym.distance_km).toFixed(2)} km away
          </p>
        )}

        <div className="gym-card-actions">
          <Link
            to={`/gyms/${gym.gym_id}`}
            className="gym-details-link"
          >
            View details
            <ArrowRight size={16} />
          </Link>

          <button
            type="button"
            className="gym-locate-button"
            onClick={() => onSelect?.(gym)}
            aria-label={`Locate ${gym.name} on map`}
            aria-pressed={selected}
            title="Show on map"
          >
            <LocateFixed size={19} />
          </button>
        </div>
      </div>
    </article>
  )
}

export default GymCard
