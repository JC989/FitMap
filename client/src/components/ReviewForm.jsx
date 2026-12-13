

import { useState, useEffect, useRef } from 'react'
import { Star, X, AlertCircle, CheckCircle } from 'lucide-react'

import './ReviewForm.css'

const ratingLabels = [
  'Poor',
  'Fair',
  'Average',
  'Good',
  'Excellent',
]

function ReviewForm({ gymName, onClose }) {
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')
  const [error, setError] = useState('')
  const [previewMessage, setPreviewMessage] = useState('')

  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()

    return () => {
      dialog.close()
    }
  }, [])

  function clearFeedback() {
    setError('')
    setPreviewMessage('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    clearFeedback()

    if (rating < 1 || rating > 5) {
      setError('Please select a rating from 1 to 5 stars.')
      return
    }

    if (photoUrl.trim()) {
      try {
        const url = new URL(photoUrl.trim())

        if (!['http:', 'https:'].includes(url.protocol)) {
          throw new Error('Invalid protocol')
        }
      } catch {
        setError('Please enter a valid HTTP or HTTPS photo URL.')
        return
      }
    }

    setPreviewMessage(
      'Review validated successfully. No database changes were made.'
    )
  }

  return (
    <dialog
      ref={dialogRef}
      className="review-form-dialog"
      aria-labelledby="review-form-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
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
          aria-label="Close review form"
        >
          <X size={23} />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>

        <div className="review-form-preview">
          Preview mode — database submissions are
          temporarily disabled.
        </div>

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
            value={photoUrl}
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

        {previewMessage && (
          <div className="review-form-success" role="status">
            <CheckCircle size={18} />
            <span>{previewMessage}</span>
          </div>
        )}

        <div className="review-form-actions">
          <button
            type="button"
            className="review-form-cancel"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="review-form-submit"
            disabled={rating === 0}
          >
            Preview Submission
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default ReviewForm
