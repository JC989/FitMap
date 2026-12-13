
import { pool } from '../config/database.js'
import {
  isValidId,
  isValidBody,
  isValidFee
} from '../utils/validation.js'

const COMMISSION_PERCENT = 15

const isValidSessionStart = (value) => {
  if (typeof value !== 'string') return false

  const match = value.match(
    /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/
  )

  if (!match) return false

  const [, day, hour, minute, second] = match
  const calendarDate = new Date(`${day}T00:00:00Z`)

  if (day.startsWith('0000-') ||
      Number.isNaN(calendarDate.getTime()) ||
      calendarDate.toISOString().slice(0, 10) !== day) {
    return false
  }

  if (Number(hour) > 23 ||
      Number(minute) > 59 ||
      Number(second) > 59) {
    return false
  }

  return Number.isFinite(Date.parse(value))
}

const isValidPrice = (value) => {
  return isValidFee(value) && Number(value) <= 999999.99
}

const calculatePlatformFee = (price) => {
  const cents = Math.round(Number(price) * 100)
  const feeCents = Math.round(cents * COMMISSION_PERCENT / 100)

  return (feeCents / 100).toFixed(2)
}

const handleError = (res, error) => {
  if (error.code === '23503') {
    return res.status(400).json({
      error: 'Referenced trainer, client or gym does not exist'
    })
  }

  if (['23502', '23514', '22P02', '22001',
       '22003', '22007', '22008'].includes(error.code)) {
    return res.status(400).json({
      error: 'Invalid booking data'
    })
  }

  console.error('Trainer booking error:', error)

  return res.status(500).json({
    error: 'Internal server error'
  })
}

export const getTrainerBookings = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM trainer_bookings
       WHERE trainer_id = $1 OR client_id = $1
       ORDER BY session_start`,
      [req.user.user_id]
    )

    res.status(200).json(rows)
  } catch (error) {
    return handleError(res, error)
  }
}

export const getTrainerBookingById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid booking ID'
      })
    }

    const { rows } = await pool.query(
      `SELECT * FROM trainer_bookings
       WHERE booking_id = $1
       AND (trainer_id = $2 OR client_id = $2)`,
      [req.params.id, req.user.user_id]
    )

    if (!rows.length) {
      return res.status(404).json({
        error: 'Booking not found'
      })
    }

    res.status(200).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const createTrainerBooking = async (req, res) => {
  try {
    if (req.user.role !== 'trainer') {
      return res.status(403).json({
        error: 'Only trainers can currently create bookings'
      })
    }

    if (!isValidBody(req.body)) {
      return res.status(400).json({
        error: 'Invalid request body'
      })
    }

    const {
      client_id,
      gym_id,
      session_start,
      duration_min,
      price
    } = req.body

    if (!isValidId(client_id) || !isValidId(gym_id)) {
      return res.status(400).json({
        error: 'Valid client and gym IDs are required'
      })
    }

    if (Number(client_id) === Number(req.user.user_id)) {
      return res.status(400).json({
        error: 'Trainers cannot book themselves'
      })
    }

    if (!isValidSessionStart(session_start)) {
      return res.status(400).json({
        error: 'Invalid session start timestamp'
      })
    }

    if (Date.parse(session_start) <= Date.now()) {
      return res.status(400).json({
        error: 'Session must be scheduled in the future'
      })
    }

    if (!Number.isInteger(duration_min) ||
        duration_min <= 0 ||
        duration_min > 2147483647) {
      return res.status(400).json({
        error: 'Invalid session duration'
      })
    }

    if (!isValidPrice(price)) {
      return res.status(400).json({
        error: 'Invalid session price'
      })
    }

    const platformFee = calculatePlatformFee(price)

    const { rows } = await pool.query(
      `INSERT INTO trainer_bookings (
         trainer_id,
         client_id,
         gym_id,
         session_start,
         duration_min,
         price,
         platform_fee
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        req.user.user_id,
        client_id,
        gym_id,
        new Date(session_start).toISOString(),
        duration_min,
        price,
        platformFee
      ]
    )

    res.status(201).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const updateTrainerBooking = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid booking ID'
      })
    }

    if (!isValidBody(req.body)) {
      return res.status(400).json({
        error: 'Invalid request body'
      })
    }

    const { status } = req.body

    if (!['completed', 'cancelled'].includes(status)) {
      return res.status(400).json({
        error: 'Only completion or cancellation is permitted'
      })
    }

    if (status === 'completed' &&
        req.user.role !== 'trainer') {
      return res.status(403).json({
        error: 'Only the assigned trainer can complete a booking'
      })
    }

    const scope = status === 'completed'
      ? `trainer_id = $3
         AND session_start <= now()`
      : '(trainer_id = $3 OR client_id = $3)'

    const { rows } = await pool.query(
      `UPDATE trainer_bookings
       SET status = $1
       WHERE booking_id = $2
       AND status = 'booked'
       AND ${scope}
       RETURNING *`,
      [status, req.params.id, req.user.user_id]
    )

    if (!rows.length) {
      return res.status(404).json({
        error: 'Booking not found or transition not permitted'
      })
    }

    res.status(200).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const deleteTrainerBooking = async (req, res) => {
  return res.status(403).json({
    error: 'Bookings cannot be permanently deleted; cancel the booking instead'
  })
}
