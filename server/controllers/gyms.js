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

// Every gym for the map pins, featured gyms first, then highest rated
export const getGymsForMap = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT g.gym_id, g.name, g.latitude, g.longitude, g.city, g.state,
              g.wheelchair_accessible, g.is_featured,
              ROUND(AVG(r.rating), 1)::float AS avg_rating,
              COUNT(r.rating)::int           AS review_count
       FROM outdoor_gyms g
       LEFT JOIN reviews_and_ratings r ON r.gym_id = g.gym_id
       GROUP BY g.gym_id
       ORDER BY g.is_featured DESC, avg_rating DESC NULLS LAST`)
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getGymsNearby = async (req, res) => {
  const lat = Number(req.query.lat)
  const lng = Number(req.query.lng)
  const radius = Number(req.query.radius ?? 5)

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(radius)) {
    return res.status(400).json({ error: 'lat, lng and radius must be numbers' })
  }

  try {
    const { rows } = await pool.query(
      `SELECT * 
       FROM (
        SELECT g.gym_id, g.name, g.street_address, g.city, g.latitude, g.longitude,
        ROUND((6371 * ACOS(LEAST(1,
        COS(RADIANS($1)) * COS(RADIANS(g.latitude)) *
        COS(RADIANS(g.longitude) - RADIANS($2)) +
        SIN(RADIANS($1)) * SIN(RADIANS(g.latitude))
        )))::numeric, 2)::float AS distance_km
        FROM outdoor_gyms g
      ) AS nearby
      WHERE distance_km <= $3
      ORDER BY distance_km;`,
      [lat, lng, radius]
    )
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({error: error.message})
  }
}

export const filterEquipment = async (req, res) => {
  const { equipment, accessible } = req.query

  if (!equipment) {
    return res.status(400).json({ error: 'equipment is required, e.g. ?equipment=Pull-up Bar' })
  }

  try {
    const { rows } = await pool.query(
      `SELECT g.gym_id, g.name, g.city, et.name AS equipment, ei.quantity, ei.condition
       FROM outdoor_gyms g
       JOIN equipment_inventory ei ON ei.gym_id = g.gym_id
      JOIN equipment_types et     ON et.equipment_type_id = ei.equipment_type_id
      WHERE LOWER(et.name) = LOWER($1)
        AND ei.condition IN ('good', 'fair')
        AND ($2::boolean IS NOT TRUE OR g.wheelchair_accessible)
      ORDER BY g.name`,
    [equipment, accessible === 'true'])
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({error: error.message})
  }
}