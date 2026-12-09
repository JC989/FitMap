import { pool } from '../config/database.js'

const fields = ['business_id', 'gym_id', 'promo_type', 'title', 'details',
  'start_date', 'end_date', 'fee']

export const getPromotions = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM promotions ORDER BY start_date DESC')
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getPromotionById = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM promotions WHERE promotion_id = $1', [req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'Promotion not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const createPromotion = async (req, res) => {
  try {
    const keys = fields.filter(f => f in req.body)
    const { rows } = await pool.query(
      `INSERT INTO promotions (${keys.join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})
       RETURNING *`, keys.map(k => req.body[k]))
    res.status(201).json(rows[0])
  } catch (error) {
    if (error.code === '23503') return res.status(400).json({ error: 'business_id or gym_id does not exist' })
    res.status(400).json({ error: error.message })
  }
}

export const updatePromotion = async (req, res) => {
  try {
    const keys = fields.filter(f => f in req.body)
    if (!keys.length) return res.status(400).json({ error: 'No valid fields to update' })
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')
    const { rows } = await pool.query(
      `UPDATE promotions SET ${sets} WHERE promotion_id = $${keys.length + 1} RETURNING *`,
      [...keys.map(k => req.body[k]), req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'Promotion not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
}

export const deletePromotion = async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM promotions WHERE promotion_id = $1', [req.params.id])
    if (!rowCount) return res.status(404).json({ error: 'Promotion not found' })
    res.status(204).end()
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getPromotionsByGym = async (req, res) => {
  try {
    const {rows} = await pool.query(
      `SELECT p.promotion_id, p.promo_type, p.title, p.details, u.username AS business, p.end_date
       FROM promotions p
       JOIN users u ON u.user_id = p.business_id
       WHERE (p.gym_id = $1 OR p.gym_id IS NULL) 
        AND CURRENT_DATE BETWEEN p.start_date AND p.end_date
       ORDER BY p.gym_id NULLS LAST, p.start_date`,
    [req.params.id])
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({error: error.message})
  }

}