import { pool } from '../config/database.js'

// booking_id is left out: Postgres generates it
const fields = ['trainer_id', 'client_id', 'gym_id', 'session_start', 'duration_min',
  'price', 'platform_fee', 'status']

export const getTrainerBookings = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM trainer_bookings ORDER BY session_start')
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getTrainerBookingById = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM trainer_bookings WHERE booking_id = $1', [req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'Booking not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const createTrainerBooking = async (req, res) => {
  try {
    // Columns left out of the body get their DEFAULT (status = 'booked')
    const keys = fields.filter(f => f in req.body)
    const { rows } = await pool.query(
      `INSERT INTO trainer_bookings (${keys.join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})
       RETURNING *`, keys.map(k => req.body[k]))
    res.status(201).json(rows[0])
  } catch (error) {
    if (error.code === '23503') return res.status(400).json({ error: 'trainer_id, client_id or gym_id does not exist' })
    res.status(400).json({ error: error.message })
  }
}

export const updateTrainerBooking = async (req, res) => {
  try {
    const keys = fields.filter(f => f in req.body)
    if (!keys.length) return res.status(400).json({ error: 'No valid fields to update' })
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')
    const { rows } = await pool.query(
      `UPDATE trainer_bookings SET ${sets} WHERE booking_id = $${keys.length + 1} RETURNING *`,
      [...keys.map(k => req.body[k]), req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'Booking not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
}

export const deleteTrainerBooking = async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM trainer_bookings WHERE booking_id = $1', [req.params.id])
    if (!rowCount) return res.status(404).json({ error: 'Booking not found' })
    res.status(204).end()
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}
