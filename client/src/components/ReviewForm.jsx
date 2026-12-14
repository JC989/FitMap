
import { useState, useEffect, useRef } from 'react'
import { Star, X, AlertCircle } from 'lucide-react'

import { reviewService } from '../services/reviewService'
import { useAuth } from '../context/useAuth'

import './ReviewForm.css'

const ratingLabels = [
  'Poor',
  'Fair',
  'Average',
  'Good',
  'Excellent',
]

function ReviewForm({ gymId, gymName, onClose, onSuccess }) {
  const { isAuthenticated, loading } = useAuth()

  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const dialogRef = useRef(null)
  const submittingRef = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()

    return () => {
      dialog.close()
    }
  }, [])

  function clearFeedback() {
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (submittingRef.current || loading) return

    clearFeedback()

    if (!isAuthenticated) {
      setError('Please sign in before submitting a review.')
      return
    }

    const numericGymId = Number(gymId)

    if (!Number.isSafeInteger(numericGymId) || numericGymId < 1) {
      setError('Invalid gym ID.')
      return
    }

    if (rating < 1 || rating > 5) {
      setError('Please select a rating from 1 to 5 stars.')
      return
    }

    if (photoUrl.trim()) {
      try {
        const url = new URL(photoUrl.trim())

        if (
          !['http:', 'https:'].includes(url.protocol) ||
          photoUrl.trim().length > 500
        ) {
          throw new Error('Invalid URL')
        }
      } catch {
        setError(
          'Please enter a valid HTTP or HTTPS photo URL (maximum 500 characters).'
        )
        return
      }
    }

    try {
      submittingRef.current = true
      setSubmitting(true)

      await reviewService.create({
        gym_id: numericGymId,
        rating,
        comment: comment.trim() || null,
        photo_url: photoUrl.trim() || null,
      })
    } catch (err) {
      if (err.status === 401) {
        setError('Please sign in before submitting a review.')
      } else if (err.status === 409) {
        setError('You have already submitted a review for this gym.')
      } else {
        setError(err.message || 'Unable to submit your review.')
      }

      return
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }

    onSuccess()
  }

  return (
    <dialog
      ref={dialogRef}
      className="review-form-dialog"
      aria-labelledby="review-form-title"
      onCancel={(event) => {
        event.preventDefault()

        if (!submittingRef.current) {
          onClose()
        }
      }}
    >
      <div className="review-form-header">
        <div>
          <span className="review-form-eyebrow">
            FITMAP COMMUNITY
          </span>

          <h2 id="review-form-title">
            Write a review
          </h2>

          <p>{gymName}</p>
        </div>

        <button
          type="button"
          className="review-form-close"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close review form"
        >
          <X size={23} />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>

        {!loading && !isAuthenticated && (
          <div className="review-form-preview">
            Please sign in to submit a review.
          </div>
        )}

        <div className="review-form-rating">
          <label>Overall rating</label>

          <div
            className="review-form-stars"
            role="group"
            aria-label="Select your rating"
            onMouseLeave={() => setHoverRating(0)}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                aria-label={`${star} out of 5 stars`}
                aria-pressed={rating === star}
                disabled={submitting}
                onMouseEnter={() => setHoverRating(star)}
                onClick={() => {
                  setRating(star)
                  clearFeedback()
                }}
                className={
                  star <= (hoverRating || rating)
                    ? 'review-form-star selected'
                    : 'review-form-star'
                }
              >
                <Star size={34} />
              </button>
            ))}
          </div>

          <p className="review-form-rating-label">
            {hoverRating || rating
              ? ratingLabels[(hoverRating || rating) - 1]
              : 'Select your rating'}
          </p>
        </div>

        <div className="review-form-field">
          <label htmlFor="review-comment">
            Tell us about your experience
          </label>

          <textarea
            id="review-comment"
            rows={5}
            maxLength={1000}
            value={comment}
            disabled={submitting}
            onChange={(event) => {
              setComment(event.target.value)
              clearFeedback()
            }}
            placeholder="Share your thoughts on the equipment, cleanliness, accessibility and overall experience."
          />

          <span className="review-form-character-count">
            {comment.length}/1000
          </span>
        </div>

        <div className="review-form-field">
          <label htmlFor="review-photo">
            Photo URL (optional)
          </label>

          <input
            id="review-photo"
            type="url"
            maxLength={500}
            value={photoUrl}
            disabled={submitting}
            onChange={(event) => {
              setPhotoUrl(event.target.value)
              clearFeedback()
            }}
            placeholder="https://example.com/photo.jpg"
          />

          <p className="review-form-hint">
            Include a link to a publicly accessible photo.
          </p>
        </div>

        {error && (
          <div className="review-form-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <div className="review-form-actions">
          <button
            type="button"
            className="review-form-cancel"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="review-form-submit"
            disabled={
              rating === 0 ||
              submitting ||
              loading ||
              !isAuthenticated
            }
          >
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default ReviewForm
