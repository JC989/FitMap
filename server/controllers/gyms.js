import { pool } from '../config/database.js'
import { findGymById, findGymsForMap, findGymsNearby, findGymsByEquipment } from '../services/gyms.js'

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
        const gym = await findGymById(req.params.id)
        if (!gym) return res.status(404).json({ error: 'Gym not found' })
        res.status(200).json(gym)
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const createGym = async (req, res) => {
    try {
        if (req.user.municipal_id == null) {
            return res.status(403).json({
                error: 'No municipality assigned'
            })
        }

        if (
            'municipal_id' in req.body &&
            String(req.body.municipal_id) !== String(req.user.municipal_id)
        ) {
            return res.status(403).json({
                error: 'You can only create gyms in your own municipality'
            })
        }

        req.body.municipal_id = req.user.municipal_id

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
        if (req.user.municipal_id == null) {
            return res.status(403).json({
                error: 'No municipality assigned'
            })
        }

        if ('municipal_id' in req.body) {
            return res.status(403).json({
                error: 'You cannot change the municipality of a gym'
            })
        }

        const keys = fields.filter(f => f in req.body)

        if (!keys.length) {
            return res.status(400).json({
                error: 'No valid fields to update'
            })
        }

        const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')

        const { rows } = await pool.query(
            `UPDATE outdoor_gyms SET ${sets}
             WHERE gym_id = $${keys.length + 1}
             AND municipal_id = $${keys.length + 2}
             RETURNING *`,
            [...keys.map(k => req.body[k]),
             req.params.id,
             req.user.municipal_id]
        )

        if (!rows.length) {
            return res.status(404).json({
                error: 'Gym not found in your municipality'
            })
        }

        res.status(200).json(rows[0])
    } catch (error) {
        res.status(400).json({ error: error.message })
    }
}

export const deleteGym = async (req, res) => {
    try {
        if (req.user.municipal_id == null) {
            return res.status(403).json({
                error: 'No municipality assigned'
            })
        }

        const { rowCount } = await pool.query(
            `DELETE FROM outdoor_gyms
             WHERE gym_id = $1 AND municipal_id = $2`,
            [req.params.id, req.user.municipal_id]
        )

        if (!rowCount) {
            return res.status(404).json({
                error: 'Gym not found in your municipality'
            })
        }

        res.status(204).end()
    } catch (error) {
        if (error.code === '23503') {
            return res.status(409).json({
                error: 'Gym has reviews, equipment or bookings; delete those first'
            })
        }

        res.status(500).json({
            error: 'Failed to delete gym'
        })
    }
}

// Every gym for the map pins, featured gyms first, then highest rated
export const getGymsForMap = async (req, res) => {
  try {
    const rows = await findGymsForMap()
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
    const rows = await findGymsNearby(lat, lng, radius)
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
    const rows = await findGymsByEquipment(equipment, accessible === 'true')
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({error: error.message})
  }
}