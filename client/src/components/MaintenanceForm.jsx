
import { useState, useEffect, useRef } from 'react'

import {
  X,
  Wrench,
  Info,
  AlertCircle,
  CheckCircle,
} from 'lucide-react'

import './ReviewForm.css'
import './MaintenanceForm.css'

const conditionLabels = {
  good: 'Good',
  fair: 'Fair',
  needs_repair: 'Needs repair',
  out_of_service: 'Out of service',
}

function MaintenanceForm({
  gymName,
  equipment = [],
  onClose,
}) {
  const [equipmentId, setEquipmentId] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [previewMessage, setPreviewMessage] = useState('')

  const dialogRef = useRef(null)

  const selectedEquipment = equipment.find(
    (item) =>
      String(item.equipment_type_id) === equipmentId
  )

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

    setPreviewMessage(
      'Report validated successfully. No database changes were made.'
    )
  }

  return (
    <dialog
      ref={dialogRef}
      className="review-form-dialog maintenance-form-dialog"
      aria-labelledby="maintenance-form-title"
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

          <h2 id="maintenance-form-title">
            Report an issue
          </h2>

          <p>{gymName}</p>
        </div>

        <button
          type="button"
          className="review-form-close"
          onClick={onClose}
          aria-label="Close maintenance form"
        >
          <X size={23} />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>

        <div className="review-form-preview">
          Preview mode — database submissions are
          temporarily disabled.
        </div>

        <div className="maintenance-form-fields">

          <div className="review-form-field">
            <label htmlFor="maintenance-equipment">
              Which equipment needs attention?
            </label>

            <select
              id="maintenance-equipment"
              value={equipmentId}
              disabled={equipment.length === 0}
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

        {previewMessage && (
          <div
            className="review-form-success"
            role="status"
          >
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
            disabled={
              !selectedEquipment ||
              !description.trim()
            }
          >
            Preview Submission
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default MaintenanceForm
