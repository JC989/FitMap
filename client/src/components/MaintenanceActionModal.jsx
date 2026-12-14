import { useEffect, useRef, useState } from 'react'

import {
  X,
  CalendarDays,
  CheckCircle,
  AlertCircle,
} from 'lucide-react'

import { municipalService } from '../services/municipalService'
import './ReviewForm.css'
import './MaintenanceManager.css'

function MaintenanceActionModal({
  request,
  gymName,
  equipmentName,
  action,
  onClose,
  onSuccess,
}) {
  const [scheduledDate, setScheduledDate] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)
  const dialogRef = useRef(null)

  const titles = {
    details: 'Maintenance request details',
    schedule: 'Schedule maintenance',
    resolve: 'Resolve maintenance request',
  }

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()

    return () => dialog.close()
  }, [])

  function formatDate(value) {
    if (!value) return 'Not available'

    const date = new Date(value)

    return Number.isNaN(date.getTime())
      ? 'Not available'
      : date.toLocaleString()
  }

  function clearFeedback() {
    setFeedback('')
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submittingRef.current || feedback) return
    clearFeedback()

    if (action === 'details') return

    if (action === 'schedule') {
      const date = new Date(scheduledDate)

      if (
        !scheduledDate ||
        Number.isNaN(date.getTime()) ||
        date.getTime() <= Date.now()
      ) {
        setError('Please select a future date and time.')
        return
      }
    }

    if (action === 'resolve' && !confirmed) {
      setError('Please confirm that the repair is complete.')
      return
    }

    try {
      submittingRef.current = true
      setSubmitting(true)
      if (action === 'schedule') {
        await municipalService.scheduleMaintenanceRequest(
          request.request_id, new Date(scheduledDate).toISOString()
        )
      } else if (action === 'resolve') {
        await municipalService.resolveMaintenanceRequest(request.request_id)
      } else {
        return
      }
      setFeedback(action === 'schedule'
        ? 'Maintenance scheduled successfully.'
        : 'Maintenance resolved successfully.')
    } catch (err) {
      setError(err.message || 'Unable to update maintenance request.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  function handleClose() {
    if (submittingRef.current) return
    if (feedback) onSuccess()
    else onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="review-form-dialog maintenance-action-dialog"
      aria-labelledby="maintenance-action-title"
      onCancel={(event) => {
        event.preventDefault()
        handleClose()
      }}
    >
      <div className="review-form-header">
        <div>
          <span className="review-form-eyebrow">
            FITMAP MUNICIPAL PORTAL
          </span>

          <h2 id="maintenance-action-title">
            {titles[action]}
          </h2>

          <p>Request #{request.request_id}</p>
        </div>

        <button
          type="button"
          className="review-form-close"
          onClick={handleClose}
          disabled={submitting}
          aria-label="Close maintenance request"
        >
          <X size={23} />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>

        <div className="maintenance-request-summary">
          <div>
            <span>Gym</span>
            <strong>{gymName}</strong>
          </div>

          <div>
            <span>Equipment</span>
            <strong>{equipmentName}</strong>
          </div>

          <div>
            <span>Status</span>
            <strong className="maintenance-status-text">
              {request.status?.replaceAll('_', ' ')}
            </strong>
          </div>

          <div>
            <span>Reported</span>
            <strong>{formatDate(request.created_at)}</strong>
          </div>

          <div>
            <span>Scheduled</span>
            <strong>{formatDate(request.scheduled_for)}</strong>
          </div>

          <div>
            <span>Resolved</span>
            <strong>{formatDate(request.resolved_at)}</strong>
          </div>
        </div>

        <div className="maintenance-request-description">
          <strong>Reported issue</strong>

          <p>
            {request.description || 'No description provided.'}
          </p>
        </div>

        {action === 'schedule' && (
          <div className="review-form-field">
            <label htmlFor="maintenance-scheduled-date">
              <CalendarDays size={16} />
              Scheduled repair date and time
            </label>

            <input
              id="maintenance-scheduled-date"
              type="datetime-local"
              value={scheduledDate}
              disabled={submitting || Boolean(feedback)}
              onChange={(event) => {
                setScheduledDate(event.target.value)
                clearFeedback()
              }}
              required
            />

            <p className="review-form-hint">
              Select when the maintenance team plans
              to repair the equipment.
            </p>
          </div>
        )}

        {action === 'resolve' && (
          <div className="maintenance-resolution-panel">
            <h3>Confirm completed repair</h3>

            <p>
              Only resolve a maintenance request when
              the reported issue has been addressed.
            </p>

            <label className="maintenance-confirmation">
              <input
                type="checkbox"
                checked={confirmed}
                disabled={submitting || Boolean(feedback)}
                onChange={(event) => {
                  setConfirmed(event.target.checked)
                  clearFeedback()
                }}
              />

              <span>
                I confirm that the equipment has been
                repaired and this request can be closed.
              </span>
            </label>
          </div>
        )}

        {error && (
          <div className="review-form-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div className="review-form-success" role="status">
            <CheckCircle size={18} />
            <span>{feedback}</span>
          </div>
        )}

        <div className="review-form-actions">
          <button
            type="button"
            className="review-form-cancel"
            onClick={handleClose}
          disabled={submitting}
          >
            {action === 'details' || feedback ? 'Close' : 'Cancel'}
          </button>

          {action !== 'details' && !feedback && (
            <button
              type="submit"
              className="review-form-submit"
              disabled={
                submitting ||
                (action === 'schedule' && !scheduledDate) ||
                (action === 'resolve' && !confirmed)
              }
            >
              {submitting ? 'Saving...' : action === 'schedule'
                ? 'Schedule Repair'
                : 'Resolve Request'}
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}

export default MaintenanceActionModal
