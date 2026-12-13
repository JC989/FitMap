
import { pool } from '../config/database.js'
import { findReviewsByGym } from '../services/reviews.js'
import {
  isValidId,
  isValidBody,
  isValidString
} from '../utils/validation.js'

const fields = ['rating', 'comment', 'photo_url']

const validateFields = (body, creating = false) => {
  if (!isValidBody(body)) {
    return 'Invalid request body'
  }

  if (creating || 'rating' in body) {
    if (!Number.isInteger(body.rating) ||
        body.rating < 1 ||
        body.rating > 5) {
      return 'Rating must be an integer between 1 and 5'
    }
  }

  if ('comment' in body &&
      body.comment !== null &&
      typeof body.comment !== 'string') {
    return 'Comment must be a string or null'
  }

  if ('photo_url' in body && body.photo_url !== null) {
    if (!isValidString(body.photo_url, 500)) {
      return 'Invalid photo URL'
    }

    try {
      const url = new URL(body.photo_url)

      if (!['http:', 'https:'].includes(url.protocol)) {
        return 'Invalid photo URL protocol'
      }
    } catch {
      return 'Invalid photo URL'
    }
  }

  return null
}

const handleError = (res, error) => {
  if (error.code === '23505') {
    return res.status(409).json({
      error: 'You already reviewed this gym; update the review instead'
    })
  }

  if (error.code === '23503') {
    return res.status(400).json({
      error: 'Referenced user or gym does not exist'
    })
  }

  if (['23502', '23514', '22P02', '22001',
       '22003'].includes(error.code)) {
    return res.status(400).json({
      error: 'Invalid review data'
    })
  }

  console.error('Review error:', error)

  return res.status(500).json({
    error: 'Internal server error'
  })
}

export const getReviews = async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM reviews_and_ratings ORDER BY created_at DESC'
    )

    res.status(200).json(rows)
  } catch (error) {
    return handleError(res, error)
  }
}

export const getReviewsByGym = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid gym ID'
      })
    }

    const rows = await findReviewsByGym(req.params.id)

    res.status(200).json(rows)
  } catch (error) {
    return handleError(res, error)
  }
}

export const getReview = async (req, res) => {
  try {
    if (!isValidId(req.params.userId) ||
        !isValidId(req.params.gymId)) {
      return res.status(400).json({
        error: 'Invalid user or gym ID'
      })
    }

    const { rows } = await pool.query(
      `SELECT * FROM reviews_and_ratings
       WHERE user_id = $1 AND gym_id = $2`,
      [req.params.userId, req.params.gymId]
    )

    if (!rows.length) {
      return res.status(404).json({
        error: 'Review not found'
      })
    }

    res.status(200).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const createReview = async (req, res) => {
  try {
    const validationError = validateFields(req.body, true)

    if (validationError) {
      return res.status(400).json({
        error: validationError
      })
    }

    if (!isValidId(req.body.gym_id)) {
      return res.status(400).json({
        error: 'Invalid gym ID'
      })
    }

    const data = {
      user_id: req.user.user_id,
      gym_id: req.body.gym_id,
      ...Object.fromEntries(
        fields
          .filter(f => f in req.body)
          .map(f => [f, req.body[f]])
      )
    }

    const keys = Object.keys(data)

    const { rows } = await pool.query(
      `INSERT INTO reviews_and_ratings (${keys.join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})
       RETURNING *`,
      keys.map(k => data[k])
    )

    res.status(201).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const updateReview = async (req, res) => {
  try {
    if (!isValidId(req.params.userId) ||
        !isValidId(req.params.gymId)) {
      return res.status(400).json({
        error: 'Invalid user or gym ID'
      })
    }

    if (Number(req.params.userId) !== Number(req.user.user_id)) {
      return res.status(403).json({
        error: 'You can only update your own reviews'
      })
    }

    const validationError = validateFields(req.body)

    if (validationError) {
      return res.status(400).json({
        error: validationError
      })
    }

    const keys = fields.filter(f => f in req.body)

    if (!keys.length) {
      return res.status(400).json({
        error: 'No valid fields to update'
      })
    }

    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')
    const n = keys.length

    const { rows } = await pool.query(
      `UPDATE reviews_and_ratings
       SET ${sets}
       WHERE user_id = $${n + 1}
       AND gym_id = $${n + 2}
       RETURNING *`,
      [
        ...keys.map(k => req.body[k]),
        req.user.user_id,
        req.params.gymId
      ]
    )

    if (!rows.length) {
      return res.status(404).json({
        error: 'Review not found'
      })
    }

    res.status(200).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const deleteReview = async (req, res) => {
  try {
    if (!isValidId(req.params.userId) ||
        !isValidId(req.params.gymId)) {
      return res.status(400).json({
        error: 'Invalid user or gym ID'
      })
    }

    if (Number(req.params.userId) !== Number(req.user.user_id)) {
      return res.status(403).json({
        error: 'You can only delete your own reviews'
      })
    }

    const { rowCount } = await pool.query(
      `DELETE FROM reviews_and_ratings
       WHERE user_id = $1 AND gym_id = $2`,
      [req.user.user_id, req.params.gymId]
    )

    if (!rowCount) {
      return res.status(404).json({
        error: 'Review not found'
      })
    }

    res.status(204).end()
  } catch (error) {
    return handleError(res, error)
  }
}
