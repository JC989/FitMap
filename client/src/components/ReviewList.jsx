
import { Star, UserCircle, MessageSquare } from 'lucide-react'
import './ReviewList.css'

function ReviewList({ reviews = [] }) {
  const averageRating = reviews.length
    ? reviews.reduce(
        (sum, review) => sum + Number(review.rating),
        0
      ) / reviews.length
    : null

  function formatDate(value) {
    if (!value) return ''

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return ''

    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }

  return (
    <div className="review-list">

      <div className="review-summary">
        <div className="review-average">
          {averageRating !== null
            ? averageRating.toFixed(1)
            : '—'}
        </div>

        <div>
          <div
            className="review-stars"
            aria-label={
              averageRating !== null
                ? `${averageRating.toFixed(1)} out of 5 stars`
                : 'Not rated'
            }
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={20}
                className={
                  star <= Math.round(averageRating || 0)
                    ? 'filled'
                    : ''
                }
              />
            ))}
          </div>

          <p>
            Based on {reviews.length}{' '}
            {reviews.length === 1 ? 'review' : 'reviews'}
          </p>
        </div>
      </div>

      {reviews.length === 0 ? (
        <div className="review-empty">
          <MessageSquare size={30} />
          <h3>No reviews yet</h3>
          <p>Be the first to share your experience.</p>
        </div>
      ) : (
        reviews.map((review) => (
          <article
            className="review-card"
            key={`${review.user_id}-${review.gym_id}`}
          >
            <div className="review-card-header">
              <UserCircle
                size={36}
                strokeWidth={1.5}
              />

              <div className="review-user">
                <h3>
                  {review.username || 'FitMap visitor'}
                </h3>

                <span>
                  {formatDate(review.created_at)}
                </span>
              </div>

              <div
                className="review-stars"
                aria-label={`${review.rating} out of 5 stars`}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={15}
                    className={
                      star <= Number(review.rating)
                        ? 'filled'
                        : ''
                    }
                  />
                ))}
              </div>
            </div>

            {review.comment && (
              <p className="review-comment">
                {review.comment}
              </p>
            )}

            {review.photo_url && (
              <a
                href={review.photo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="review-photo-link"
              >
                View attached photo
              </a>
            )}
          </article>
        ))
      )}
    </div>
  )
}

export default ReviewList
