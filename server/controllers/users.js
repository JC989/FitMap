import { pool } from '../config/database.js'

const publicColumns = 'user_id, municipal_id, role, username, email, created_at'

const fields = ['username', 'email']

export const getUsers = async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT ${publicColumns} FROM users ORDER BY user_id`)
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getUserById = async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT ${publicColumns} FROM users WHERE user_id = $1`, [req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'User not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const updateUser = async (req, res) => {
    try {
      if ('role' in req.body || 'municipal_id' in req.body) {
        return res.status(403).json({
            error: 'You cannot modify role or municipality'
        })
    }
    const keys = fields.filter(f => f in req.body)
    if (!keys.length) return res.status(400).json({ error: 'No valid fields to update' })
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')
    const { rows } = await pool.query(
      `UPDATE users SET ${sets} WHERE user_id = $${keys.length + 1} RETURNING ${publicColumns}`,
      [...keys.map(k => req.body[k]), req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'User not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'Username or email is already taken' })
    res.status(400).json({ error: error.message })
  }
}

export const deleteUser = async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM users WHERE user_id = $1', [req.params.id])
    if (!rowCount) return res.status(404).json({ error: 'User not found' })
    res.status(204).end()
  } catch (error) {
    if (error.code === '23503') return res.status(409).json({ error: 'User has reviews, bookings, requests or promotions; delete those first' })
    res.status(500).json({ error: error.message })
  }
}
