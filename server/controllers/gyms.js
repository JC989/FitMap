import { handleControllerError } from '../utils/controllerError.js'
import { pool } from '../config/database.js'
import { findGymById, findGymsForMap, findGymsNearby, findGymsByEquipment } from '../services/gyms.js'
import {
  isValidId,
  isValidBody,
  isValidString
} from '../utils/validation.js'

const fields = ['municipal_id','name','street_address','city','state','zip_code',
  'latitude','longitude','photo_url','wheelchair_accessible','accessibility_notes','is_featured']


  const validateGymFields = (body, creating = false) => {
    if (!isValidBody(body)) {
      return 'Invalid request body'
    }

    if (
      (creating || Object.hasOwn(body, 'name')) &&
      !isValidString(body.name, 150)
    ) {
      return 'Invalid gym name'
    }

    const stringLimits = {
      street_address: 255,
      city: 100,
      state: 50,
      zip_code: 10,
      photo_url: 500
    }

    for (const [field, limit] of Object.entries(stringLimits)) {
      if (
        Object.hasOwn(body, field) &&
        body[field] !== null &&
        (
          typeof body[field] !== 'string' ||
          body[field].length > limit
        )
      ) {
        return `Invalid ${field}`
      }
    }

    for (const [field, limit] of [
      ['latitude', 90],
      ['longitude', 180]
    ]) {
      if (
        Object.hasOwn(body, field) &&
        body[field] !== null
      ) {
        const value = body[field]

        if (
          (typeof value !== 'number' &&
            typeof value !== 'string') ||
          (typeof value === 'string' && !value.trim()) ||
          !Number.isFinite(Number(value)) ||
          Math.abs(Number(value)) > limit
        ) {
          return `Invalid ${field}`
        }
      }
    }

    for (const field of [
      'wheelchair_accessible',
      'is_featured'
    ]) {
      if (
        Object.hasOwn(body, field) &&
        typeof body[field] !== 'boolean'
      ) {
        return `Invalid ${field}`
      }
    }

    if (
      Object.hasOwn(body, 'accessibility_notes') &&
      body.accessibility_notes !== null &&
      typeof body.accessibility_notes !== 'string'
    ) {
      return 'Invalid accessibility notes'
    }

    if (body.photo_url) {
      try {
        const url = new URL(body.photo_url)

        if (!['http:', 'https:'].includes(url.protocol)) {
          return 'Invalid photo URL'
        }
      } catch {
        return 'Invalid photo URL'
      }
    }

    return null
  }


export const getGyms = async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM outdoor_gyms ORDER BY gym_id')
        res.status(200).json(rows)
    } catch (error) {
        return handleControllerError(res, error)
    }
}

export const getGymById = async (req, res) => {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          error: 'Invalid gym ID'
        })
      }
        const gym = await findGymById(req.params.id)
        if (!gym) return res.status(404).json({ error: 'Gym not found' })
        res.status(200).json(gym)
    } catch (error) {
        return handleControllerError(res, error)
    }
}

export const createGym = async (req, res) => {
    try {
        if (req.user.municipal_id == null) {
            return res.status(403).json({
                error: 'No municipality assigned'
            })
        }
        const validationError = validateGymFields(req.body, true)

        if (validationError) {
          return res.status(400).json({
            error: validationError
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
    return handleControllerError(res, error)
  }
}

export const updateGym = async (req, res) => {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          error: 'Invalid gym ID'
        })
      }

        if (req.user.municipal_id == null) {
            return res.status(403).json({
                error: 'No municipality assigned'
            })
        }

        const validationError = validateGymFields(req.body)

        if (validationError) {
          return res.status(400).json({
            error: validationError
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
        return handleControllerError(res, error)
    }
}

export const deleteGym = async (req, res) => {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          error: 'Invalid gym ID'
        })
      }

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
    return handleControllerError(res, error)
  }
}

export const getGymsNearby = async (req, res) => {
  const { lat: rawLat, lng: rawLng, radius: rawRadius = '5' } = req.query

  if (
    ![rawLat, rawLng, rawRadius].every(
      value => typeof value === 'string' && value.trim()
    )
  ) {
    return res.status(400).json({
      error: 'Valid coordinates and radius are required'
    })
  }

  const lat = Number(rawLat)
  const lng = Number(rawLng)
  const radius = Number(rawRadius)

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    !Number.isFinite(radius) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180 ||
    radius <= 0 ||
    radius > 50
  ) {
    return res.status(400).json({
      error: 'Invalid coordinates or search radius'
    })
  }

  try {
    const rows = await findGymsNearby(lat, lng, radius)
    res.status(200).json(rows)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export const filterEquipment = async (req, res) => {
  const { equipment, accessible } = req.query

  if (
    typeof equipment !== 'string' ||
    !equipment.trim() ||
    equipment.length > 100
  ) {
    return res.status(400).json({
      error: 'A valid equipment name is required'
    })
  }

  if (
    accessible !== undefined &&
    !['true', 'false'].includes(accessible)
  ) {
    return res.status(400).json({
      error: 'accessible must be true or false'
    })
  }

  try {
    const rows = await findGymsByEquipment(equipment, accessible === 'true')
    res.status(200).json(rows)
  } catch (error) {
    return handleControllerError(res, error)
  }
}
