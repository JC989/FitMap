
import { pool } from '../config/database.js'
import {
  isValidId,
  isValidBody,
  isValidString,
  isValidDate,
  isValidFee
} from '../utils/validation.js'

const fields = [
  'gym_id',
  'promo_type',
  'title',
  'details',
  'start_date',
  'end_date',
  'fee'
]

const validateFields = (body, creating = false) => {
  if (!isValidBody(body)) {
    return 'Invalid request body'
  }

  if ('gym_id' in body &&
      body.gym_id !== null &&
      !isValidId(body.gym_id)) {
    return 'Invalid gym ID'
  }

  if (creating || 'promo_type' in body) {
    if (!['offer', 'ad'].includes(body.promo_type)) {
      return 'Invalid promotion type'
    }
  }

  if (creating || 'title' in body) {
    if (!isValidString(body.title, 150)) {
      return 'A valid title is required'
    }
  }

  if ('details' in body &&
      body.details !== null &&
      typeof body.details !== 'string') {
    return 'Details must be a string or null'
  }

  if (creating || 'start_date' in body) {
    if (!isValidDate(body.start_date)) {
      return 'Invalid start date'
    }
  }

  if (creating || 'end_date' in body) {
    if (!isValidDate(body.end_date)) {
      return 'Invalid end date'
    }
  }

  if ('start_date' in body &&
      'end_date' in body &&
      body.end_date < body.start_date) {
    return 'End date cannot be before start date'
  }

  if (creating || 'fee' in body) {
    if (!isValidFee(body.fee)) {
      return 'Invalid promotion fee'
    }
  }

  return null
}

const handleError = (res, error) => {
  if (error.code === '23503') {
    return res.status(400).json({
      error: 'Referenced business or gym does not exist'
    })
  }

  if (['23502', '23514', '22P02', '22001',
       '22003', '22007', '22008'].includes(error.code)) {
    return res.status(400).json({
      error: 'Invalid promotion data'
    })
  }

  console.error('Promotion error:', error)

  return res.status(500).json({
    error: 'Internal server error'
  })
}

export const getPromotions = async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM promotions ORDER BY start_date DESC'
    )

    res.status(200).json(rows)
  } catch (error) {
    return handleError(res, error)
  }
}

export const getPromotionById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid promotion ID'
      })
    }

    const { rows } = await pool.query(
      'SELECT * FROM promotions WHERE promotion_id = $1',
      [req.params.id]
    )

    if (!rows.length) {
      return res.status(404).json({
        error: 'Promotion not found'
      })
    }

    res.status(200).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const createPromotion = async (req, res) => {
  try {
    const validationError = validateFields(req.body, true)

    if (validationError) {
      return res.status(400).json({ error: validationError })
    }

    const data = {
      ...Object.fromEntries(
        fields
          .filter(f => f in req.body)
          .map(f => [f, req.body[f]])
      ),
      business_id: req.user.user_id
    }

    const keys = Object.keys(data)

    const { rows } = await pool.query(
      `INSERT INTO promotions (${keys.join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})
       RETURNING *`,
      keys.map(k => data[k])
    )

    res.status(201).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const updatePromotion = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid promotion ID'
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
      `UPDATE promotions
       SET ${sets}
       WHERE promotion_id = $${keys.length + 1}
       AND business_id = $${keys.length + 2}
       RETURNING *`,
      [
        ...keys.map(k => req.body[k]),
        req.params.id,
        req.user.user_id
      ]
    )

    if (!rows.length) {
      return res.status(404).json({
        error: 'Promotion not found'
      })
    }

    res.status(200).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const deletePromotion = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid promotion ID'
      })
    }

    const { rowCount } = await pool.query(
      `DELETE FROM promotions
       WHERE promotion_id = $1
       AND business_id = $2`,
      [req.params.id, req.user.user_id]
    )

    if (!rowCount) {
      return res.status(404).json({
        error: 'Promotion not found'
      })
    }

    res.status(204).end()
  } catch (error) {
    return handleError(res, error)
  }
}

export const getPromotionsByGym = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid gym ID'
      })
    }

    const { rows } = await pool.query(
      `SELECT p.promotion_id, p.promo_type, p.title,
              p.details, u.username AS business, p.end_date
       FROM promotions p
       JOIN users u ON u.user_id = p.business_id
       WHERE (p.gym_id = $1 OR p.gym_id IS NULL)
         AND CURRENT_DATE BETWEEN p.start_date AND p.end_date
       ORDER BY p.gym_id NULLS LAST, p.start_date`,
      [req.params.id]
    )

    res.status(200).json(rows)
  } catch (error) {
    return handleError(res, error)
  }
}
