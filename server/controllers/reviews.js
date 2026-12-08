import { pool } from '../config/database.js'

const fields = ['rating', 'comment', 'photo_url']

export const getReviews = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM reviews_and_ratings ORDER BY created_at DESC')
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getReviewsByGym = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT r.*, u.username
       FROM reviews_and_ratings r
       JOIN users u ON u.user_id = r.user_id
       WHERE r.gym_id = $1
       ORDER BY r.created_at DESC`, [req.params.id])
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getReview = async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM reviews_and_ratings WHERE user_id = $1 AND gym_id = $2',
      [req.params.userId, req.params.gymId])
    if (!rows.length) return res.status(404).json({ error: 'Review not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const createReview = async (req, res) => {
  try {
    const keys = ['user_id', 'gym_id', ...fields].filter(f => f in req.body)
    const { rows } = await pool.query(
      `INSERT INTO reviews_and_ratings (${keys.join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})
       RETURNING *`, keys.map(k => req.body[k]))
    res.status(201).json(rows[0])
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'This user already reviewed this gym; update the review instead' })
    if (error.code === '23503') return res.status(400).json({ error: 'user_id or gym_id does not exist' })
    res.status(400).json({ error: error.message })
  }
}

export const updateReview = async (req, res) => {
  try {
    const keys = fields.filter(f => f in req.body)
    if (!keys.length) return res.status(400).json({ error: 'No valid fields to update' })
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')
    const n = keys.length
    const { rows } = await pool.query(
      `UPDATE reviews_and_ratings SET ${sets}
       WHERE user_id = $${n + 1} AND gym_id = $${n + 2} RETURNING *`,
      [...keys.map(k => req.body[k]), req.params.userId, req.params.gymId])
    if (!rows.length) return res.status(404).json({ error: 'Review not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
}

export const deleteReview = async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM reviews_and_ratings WHERE user_id = $1 AND gym_id = $2',
      [req.params.userId, req.params.gymId])
    if (!rowCount) return res.status(404).json({ error: 'Review not found' })
    res.status(204).end()
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}
