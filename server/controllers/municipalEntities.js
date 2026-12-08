import { pool } from '../config/database.js'

const fields = ['name', 'entity_type', 'contact_email', 'phone', 'plan_tier']

export const getMunicipalEntities = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM municipal_entities ORDER BY municipal_id')
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getMunicipalEntityById = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM municipal_entities WHERE municipal_id = $1', [req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'Municipal entity not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const createMunicipalEntity = async (req, res) => {
  try {
    const keys = fields.filter(f => f in req.body)
    const { rows } = await pool.query(
      `INSERT INTO municipal_entities (${keys.join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})
       RETURNING *`, keys.map(k => req.body[k]))
    res.status(201).json(rows[0])
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
}

export const updateMunicipalEntity = async (req, res) => {
  try {
    const keys = fields.filter(f => f in req.body)
    if (!keys.length) return res.status(400).json({ error: 'No valid fields to update' })
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')
    const { rows } = await pool.query(
      `UPDATE municipal_entities SET ${sets} WHERE municipal_id = $${keys.length + 1} RETURNING *`,
      [...keys.map(k => req.body[k]), req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'Municipal entity not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
}

export const deleteMunicipalEntity = async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM municipal_entities WHERE municipal_id = $1', [req.params.id])
    if (!rowCount) return res.status(404).json({ error: 'Municipal entity not found' })
    res.status(204).end()
  } catch (error) {
    if (error.code === '23503') return res.status(409).json({ error: 'Municipal entity still has gyms or users; delete or reassign those first' })
    res.status(500).json({ error: error.message })
  }
}
