import { pool } from '../config/database.js'

const fields = ['municipal_id','name','street_address','city','state','zip_code',
  'latitude','longitude','photo_url','wheelchair_accessible','accessibility_notes','is_featured']

export const getGyms = async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM outdoor_gyms ORDER BY gym_id')
        res.status(200).json(rows) 
    } catch (error) {
        res.status(500).json({ error: error.message }) 
    }
}

export const getGymById = async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM outdoor_gyms WHERE gym_id = $1', [req.params.id])
        if (!rows.length) return res.status(404).json({error: 'Gym not found' })
            res.status(200).json(rows[0])
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const createGym = async (req, res) => {
  try {
    // Only insert the fields that were sent, so the rest get their DEFAULT (e.g. is_featured = false)
    const keys = fields.filter(f => f in req.body)
    const { rows } = await pool.query(
      `INSERT INTO outdoor_gyms (${keys.join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})
       RETURNING *`, keys.map(k => req.body[k]))
    res.status(201).json(rows[0])
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
}

export const updateGym = async (req, res) => {
  try {
    const keys = fields.filter(f => f in req.body)
    if (!keys.length) return res.status(400).json({ error: 'No valid fields to update' })
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')
    const { rows } = await pool.query(
      `UPDATE outdoor_gyms SET ${sets} WHERE gym_id = $${keys.length + 1} RETURNING *`,
      [...keys.map(k => req.body[k]), req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'Gym not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
}

export const deleteGym = async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM outdoor_gyms WHERE gym_id = $1', [req.params.id])
    if (!rowCount) return res.status(404).json({ error: 'Gym not found' })
    res.status(204).end()
  } catch (error) {
    if (error.code === '23503') return res.status(409).json({ error: 'Gym has reviews, equipment or bookings; delete those first' })
    res.status(500).json({ error: error.message })
  }
}