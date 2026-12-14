
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import {
  ArrowLeft,
  MapPin,
  Star,
  Accessibility,
  Dumbbell,
  Flag,
  AlertCircle,
  LoaderCircle,
  Info,
} from 'lucide-react'

import GymMap from '../components/GymMap'
import EquipmentList from '../components/EquipmentList'
import ReviewList from '../components/ReviewList'
import ReviewForm from '../components/ReviewForm'
import MaintenanceForm from '../components/MaintenanceForm'

import { gymService } from '../services/gymService'
import { useAuth } from '../context/useAuth'
import { getGymImage } from '../utils/gymImages'

import './GymDetails.css'

function GymDetails() {
  const { gymId } = useParams()
  const { isAuthenticated, loading: authLoading } = useAuth()

  const [gym, setGym] = useState(null)
  const [equipment, setEquipment] = useState([])
  const [reviews, setReviews] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [failedPhoto, setFailedPhoto] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [showMaintenanceForm, setShowMaintenanceForm] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadGymDetails() {
      try {
        setLoading(true)
        setError('')

        const [
          gymData,
          equipmentData,
          reviewData,
        ] = await Promise.all([
          gymService.getById(gymId),
          gymService.getEquipment(gymId),
          gymService.getReviews(gymId),
        ])

        if (cancelled) return

        if (!gymData) {
          throw new Error('Gym not found.')
        }

        setGym(gymData)
        setEquipment(equipmentData)
        setReviews(reviewData)
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || 'Unable to load gym details.'
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadGymDetails()

    return () => {
      cancelled = true
    }
  }, [gymId, reloadKey])

  if (loading) {
    return (
      <main className="gym-details-page">
        <div className="gym-details-status">
          <LoaderCircle
            size={36}
            className="gym-details-spinner"
          />
          <p>Loading gym details...</p>
        </div>
      </main>
    )
  }

  if (error || !gym) {
    return (
      <main className="gym-details-page">
        <div className="gym-details-status">
          <AlertCircle size={36} />

          <h2>Unable to load gym details</h2>

          <p>{error || 'Gym not found.'}</p>

          <button
            className="primary-button"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Try again
          </button>

          <Link to="/explore">
            Back to explore
          </Link>
        </div>
      </main>
    )
  }

  // Use the database photo or local gym illustration
  const localImage = getGymImage(gym.gym_id)
  const photoUrl = gym.photo_url || localImage
  const isIllustration = Boolean(
    localImage && photoUrl === localImage
  )

  const averageRating = reviews.length
    ? reviews.reduce(
        (sum, review) => sum + Number(review.rating),
        0
      ) / reviews.length
    : null

  const address = [
    gym.street_address,
    gym.city,
    gym.state,
    gym.zip_code,
  ]
    .filter(Boolean)
    .join(', ')

  const hasCoordinates =
    gym.latitude != null &&
    gym.longitude != null &&
    gym.latitude !== '' &&
    gym.longitude !== '' &&
    Number.isFinite(Number(gym.latitude)) &&
    Number.isFinite(Number(gym.longitude)) &&
    Math.abs(Number(gym.latitude)) <= 90 &&
    Math.abs(Number(gym.longitude)) <= 180

  const mapGym = {
    ...gym,
    avg_rating:
      averageRating !== null
        ? Number(averageRating.toFixed(1))
        : null,
    review_count: reviews.length,
  }

  return (
    <main className="gym-details-page">

      <Link
        to="/explore"
        className="gym-back-link"
      >
        <ArrowLeft size={18} />
        Back to explore
      </Link>

      {/* Gym photograph or illustration */}

      <section className="gym-details-hero">
        {photoUrl && failedPhoto !== photoUrl ? (
          <>
            <img
              src={photoUrl}
              alt={
                isIllustration
                  ? `AI-generated illustration of ${gym.name}`
                  : gym.name
              }
              onError={() => setFailedPhoto(photoUrl)}
            />

            {isIllustration && (
              <span className="gym-details-image-credit">
                AI-generated illustration
              </span>
            )}
          </>
        ) : (
          <div className="gym-details-hero-placeholder">
            <Dumbbell size={85} strokeWidth={1.2} />
          </div>
        )}

        {gym.is_featured && (
          <span className="gym-details-featured">
            Featured gym
          </span>
        )}
      </section>

      {/* Gym overview */}

      <section className="gym-details-overview">

        <span className="section-eyebrow">
          OUTDOOR FITNESS AREA
        </span>

        <h1>{gym.name}</h1>

        <div className="gym-details-address">
          <MapPin size={20} />
          <span>{address || 'Address unavailable'}</span>
        </div>

        <div className="gym-details-meta">
          <div className="gym-details-rating">
            <Star size={20} />

            {averageRating !== null ? (
              <>
                <strong>
                  {averageRating.toFixed(1)}
                </strong>

                <span>
                  ({reviews.length}{' '}
                  {reviews.length === 1
                    ? 'review'
                    : 'reviews'})
                </span>
              </>
            ) : (
              <span>No reviews yet</span>
            )}
          </div>

          <div className="gym-details-free">
            Free outdoor gym
          </div>

          {gym.wheelchair_accessible && (
            <div className="gym-details-accessible">
              <Accessibility size={19} />
              Wheelchair accessible
            </div>
          )}
        </div>

        <div className="gym-details-actions">
          <button
            type="button"
            className="gym-review-button"
            onClick={() => setShowReviewForm(true)}
            disabled={authLoading}
          >
            <Star size={19} />
            Write a review
          </button>

          <button
            type="button"
            className="gym-report-button"
            onClick={() => setShowMaintenanceForm(true)}
            disabled={authLoading}
          >
            <Flag size={19} />
            Report an issue
          </button>
        </div>

        <p className="gym-actions-note">
          {authLoading
            ? 'Checking sign-in status...'
            : isAuthenticated
              ? 'Share your experience and help keep outdoor gyms safe by reporting equipment issues.'
              : 'Sign in to submit reviews and report equipment issues.'}
        </p>

      </section>

      {/* Main content */}

      <div className="gym-details-layout">

        <div className="gym-details-main">

          <section className="gym-details-section">
            <h2>Equipment inventory</h2>

            <p className="gym-section-description">
              Explore the available equipment,
              quantities and current conditions.
            </p>

            <EquipmentList equipment={equipment} />
          </section>

          <section className="gym-details-section">
            <h2>Accessibility information</h2>

            <div className="gym-accessibility-panel">
              <Accessibility size={26} />

              <div>
                <h3>
                  {gym.wheelchair_accessible
                    ? 'Wheelchair accessible'
                    : 'Not marked as wheelchair accessible'}
                </h3>

                <p>
                  {gym.accessibility_notes ||
                    'No additional accessibility notes available.'}
                </p>
              </div>
            </div>
          </section>

          <section
            className="gym-details-section"
            id="reviews"
          >
            <h2>Visitor reviews</h2>

            <p className="gym-section-description">
              See what other visitors have shared
              about this outdoor fitness area.
            </p>

            <ReviewList reviews={reviews} />
          </section>

        </div>

        {/* Location sidebar */}

        <aside className="gym-details-sidebar">

          <section className="gym-details-section">
            <h2>Location</h2>

            <p className="gym-section-description">
              Find this outdoor gym on the map.
            </p>

            {hasCoordinates ? (
              <div className="gym-details-map">
                <GymMap
                  gyms={[mapGym]}
                  selectedGym={mapGym}
                />
              </div>
            ) : (
              <div className="gym-location-unavailable">
                <MapPin size={26} />
                <p>Map coordinates unavailable.</p>
              </div>
            )}

            <div className="gym-location-address">
              <MapPin size={18} />
              <span>{address || 'Address unavailable'}</span>
            </div>
          </section>

          <div className="gym-community-note">
            <Info size={22} />

            <div>
              <h3>Keep our gyms accessible.</h3>

              <p>
                Sharing your experience and reporting
                damaged equipment helps communities
                maintain their outdoor fitness spaces.
              </p>
            </div>
          </div>

        </aside>

      </div>

      {/* Review submission form */}

      {showReviewForm && (
        <ReviewForm
          gymId={gym.gym_id}
          gymName={gym.name}
          onClose={() => setShowReviewForm(false)}
          onSuccess={() => {
            setShowReviewForm(false)
            setReloadKey((key) => key + 1)
          }}
        />
      )}

      {/* Maintenance report form */}

      {showMaintenanceForm && (
        <MaintenanceForm
          gymId={gym.gym_id}
          gymName={gym.name}
          equipment={equipment}
          onClose={() => setShowMaintenanceForm(false)}
          onSuccess={() => {
            setShowMaintenanceForm(false)
            setReloadKey((key) => key + 1)
          }}
        />
      )}

    </main>
  )
}

export default GymDetails
