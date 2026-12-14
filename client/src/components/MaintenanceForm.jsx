import { useState, useEffect, useRef } from 'react'

import {
  X,
  Wrench,
  Info,
  AlertCircle,
  CheckCircle,
} from 'lucide-react'

import { useAuth } from '../context/useAuth'
import { municipalService } from '../services/municipalService'

import './ReviewForm.css'
import './MaintenanceForm.css'

const conditionLabels = {
  good: 'Good',
  fair: 'Fair',
  needs_repair: 'Needs repair',
  out_of_service: 'Out of service',
}

function MaintenanceForm({
  gymId,
  gymName,
  equipment = [],
  onClose,
  onSuccess,
}) {
  const { isAuthenticated, loading: authLoading } = useAuth()

  const [equipmentId, setEquipmentId] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const dialogRef = useRef(null)
  const submittingRef = useRef(false)

  const selectedEquipment = equipment.find(
    (item) =>
      String(item.equipment_type_id) === equipmentId
  )

  const formDisabled =
    authLoading ||
    !isAuthenticated ||
    submitting ||
    Boolean(successMessage)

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

    if (submittingRef.current || successMessage) {
      return
    }

    clearFeedback()

    if (authLoading || !isAuthenticated) {
      setError('Please sign in to submit a maintenance report.')
      return
    }

    if (!Number.isInteger(Number(gymId)) || Number(gymId) <= 0) {
      setError('Invalid gym ID.')
      return
    }

    if (!selectedEquipment) {
      setError('Please select a piece of equipment.')
      return
    }

    if (!description.trim()) {
      setError('Please describe the equipment issue.')
      return
    }

    if (description.length > 1000) {
      setError('Description cannot exceed 1000 characters.')
      return
    }

    try {
      submittingRef.current = true
      setSubmitting(true)

      await municipalService.createMaintenanceRequest({
        gym_id: Number(gymId),
        equipment_type_id: Number(equipmentId),
        description: description.trim(),
      })

      setSuccessMessage(
        'Maintenance report submitted successfully. Thank you for helping keep our outdoor gyms safe!'
      )
    } catch (err) {
      if (err.status === 401) {
        setError('Your session has expired. Please sign in again.')
      } else {
        setError(
          err.message || 'Unable to submit maintenance report.'
        )
      }
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  // Refresh the page on close, so the success message stays visible until then
  function handleClose() {
    if (submittingRef.current) return
    if (successMessage) onSuccess()
    else onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="review-form-dialog maintenance-form-dialog"
      aria-labelledby="maintenance-form-title"
      onCancel={(event) => {
        event.preventDefault()

        handleClose()
      }}
    >
      <div className="review-form-header">
        <div>
          <span className="review-form-eyebrow">
            FITMAP COMMUNITY
          </span>

          <h2 id="maintenance-form-title">
            Report an issue
          </h2>

          <p>{gymName}</p>
        </div>

        <button
          type="button"
          className="review-form-close"
          onClick={handleClose}
          disabled={submitting}
          aria-label="Close maintenance form"
        >
          <X size={23} />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>

        {authLoading ? (
          <div className="review-form-preview">
            Checking your sign-in status...
          </div>
        ) : !isAuthenticated ? (
          <div className="review-form-preview">
            Please sign in to submit a maintenance report.
          </div>
        ) : null}

        <div className="maintenance-form-fields">

          <div className="review-form-field">
            <label htmlFor="maintenance-equipment">
              Which equipment needs attention?
            </label>

            <select
              id="maintenance-equipment"
              value={equipmentId}
              disabled={
                formDisabled || equipment.length === 0
              }
              onChange={(event) => {
                setEquipmentId(event.target.value)
                clearFeedback()
              }}
              required
            >
              <option value="">
                Select equipment
              </option>

              {equipment.map((item) => (
                <option
                  key={item.equipment_type_id}
                  value={String(item.equipment_type_id)}
                >
                  {item.name}
                </option>
              ))}
            </select>

            {equipment.length === 0 && (
              <p className="review-form-hint">
                No equipment is currently listed for
                this gym.
              </p>
            )}
          </div>

          {selectedEquipment && (
            <div className="maintenance-equipment-summary">
              <div className="maintenance-equipment-icon">
                <Wrench size={22} />
              </div>

              <div className="maintenance-equipment-info">
                <strong>{selectedEquipment.name}</strong>

                <span>
                  Quantity: {selectedEquipment.quantity}
                </span>

                <span>
                  Current condition:{' '}
                  {conditionLabels[
                    selectedEquipment.condition
                  ] || 'Unknown'}
                </span>
              </div>
            </div>
          )}

          <div className="review-form-field">
            <label htmlFor="maintenance-description">
              Describe the issue
            </label>

            <textarea
              id="maintenance-description"
              rows={5}
              maxLength={1000}
              value={description}
              disabled={formDisabled}
              required
              onChange={(event) => {
                setDescription(event.target.value)
                clearFeedback()
              }}
              placeholder="Describe what is damaged, broken, or unsafe about the equipment. Include any details that may help the maintenance team."
            />

            <span className="review-form-character-count">
              {description.length}/1000
            </span>
          </div>

          <div className="maintenance-form-note">
            <Info size={19} />

            <p>
              Maintenance reports help municipal teams
              identify equipment that needs attention
              and keep outdoor fitness areas safe.
            </p>
          </div>

        </div>

        {error && (
          <div className="review-form-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div
            className="review-form-success"
            role="status"
          >
            <CheckCircle size={18} />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="review-form-actions">
          <button
            type="button"
            className="review-form-cancel"
            onClick={handleClose}
            disabled={submitting}
          >
            {successMessage ? 'Close' : 'Cancel'}
          </button>

          {!successMessage && (
            <button
              type="submit"
              className="review-form-submit"
              disabled={
                formDisabled ||
                !selectedEquipment ||
                !description.trim()
              }
            >
              {submitting
                ? 'Submitting...'
                : 'Submit Report'}
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}

export default MaintenanceForm