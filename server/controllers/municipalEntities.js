
import { pool } from '../config/database.js'
import {
  isValidId,
  isValidBody,
  isValidString
} from '../utils/validation.js'

const fields = [
  'name',
  'entity_type',
  'contact_email',
  'phone',
  'plan_tier'
]

const validateFields = (body, creating = false) => {
  if (!isValidBody(body)) {
    return 'Invalid request body'
  }

  if (creating || 'name' in body) {
    if (!isValidString(body.name, 150)) {
      return 'A valid name is required'
    }
  }

  if (creating || 'entity_type' in body) {
    if (!isValidString(body.entity_type, 50)) {
      return 'A valid entity type is required'
    }
  }

  if ('contact_email' in body && body.contact_email !== null) {
    if (!isValidString(body.contact_email, 255) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.contact_email)) {
      return 'Invalid contact email'
    }
  }

  if ('phone' in body && body.phone !== null) {
    if (!isValidString(body.phone, 20)) {
      return 'Invalid phone number'
    }
  }

  if ('plan_tier' in body &&
      !['free', 'premium', 'analytics'].includes(body.plan_tier)) {
    return 'Invalid plan tier'
  }

  return null
}

const handleError = (res, error) => {
  if (['23502', '23514', '22P02', '22001', '22003'].includes(error.code)) {
    return res.status(400).json({
      error: 'Invalid municipal entity data'
    })
  }

  console.error('Municipal entity error:', error)
  return res.status(500).json({
    error: 'Internal server error'
  })
}

export const getMunicipalEntities = async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM municipal_entities ORDER BY municipal_id'
    )

    res.status(200).json(rows)
  } catch (error) {
    return handleError(res, error)
  }
}

export const getMunicipalEntityById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid municipality ID'
      })
    }

    const { rows } = await pool.query(
      'SELECT * FROM municipal_entities WHERE municipal_id = $1',
      [req.params.id]
    )

    if (!rows.length) {
      return res.status(404).json({
        error: 'Municipal entity not found'
      })
    }

    res.status(200).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const createMunicipalEntity = async (req, res) => {
  try {
    const validationError = validateFields(req.body, true)

    if (validationError) {
      return res.status(400).json({ error: validationError })
    }

    const keys = fields.filter(f => f in req.body)

    const { rows } = await pool.query(
      `INSERT INTO municipal_entities (${keys.join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})
       RETURNING *`,
      keys.map(k => req.body[k])
    )

    res.status(201).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const updateMunicipalEntity = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid municipality ID'
      })
    }

    const validationError = validateFields(req.body)

    if (validationError) {
      return res.status(400).json({ error: validationError })
    }

    const keys = fields.filter(f => f in req.body)

    if (!keys.length) {
      return res.status(400).json({
        error: 'No valid fields to update'
      })
    }

    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')

    const { rows } = await pool.query(
      `UPDATE municipal_entities
       SET ${sets}
       WHERE municipal_id = $${keys.length + 1}
       RETURNING *`,
      [...keys.map(k => req.body[k]), req.params.id]
    )

    if (!rows.length) {
      return res.status(404).json({
        error: 'Municipal entity not found'
      })
    }

    res.status(200).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const deleteMunicipalEntity = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid municipality ID'
      })
    }

    const { rowCount } = await pool.query(
      'DELETE FROM municipal_entities WHERE municipal_id = $1',
      [req.params.id]
    )

    if (!rowCount) {
      return res.status(404).json({
        error: 'Municipal entity not found'
      })
    }

    res.status(204).end()
  } catch (error) {
    if (error.code === '23503') {
      return res.status(409).json({
        error: 'Municipal entity still has gyms or users; delete or reassign those first'
      })
    }

    return handleError(res, error)
  }
}
