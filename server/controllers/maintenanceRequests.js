import { pool } from '../config/database.js'

const fields = ['gym_id', 'equipment_type_id', 'reported_by', 'handled_by', 'description',
  'status', 'scheduled_for', 'resolved_at']

export const getMaintenanceRequests = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM maintenance_requests ORDER BY created_at DESC')
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getMaintenanceRequestById = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM maintenance_requests WHERE request_id = $1', [req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'Maintenance request not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const createMaintenanceRequest = async (req, res) => {
  try {
    const keys = fields.filter(f => f in req.body)
    const { rows } = await pool.query(
      `INSERT INTO maintenance_requests (${keys.join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})
       RETURNING *`, keys.map(k => req.body[k]))
    res.status(201).json(rows[0])
  } catch (error) {
    if (error.code === '23503') return res.status(400).json({ error: 'That gym does not list that equipment type, or the user does not exist' })
    res.status(400).json({ error: error.message })
  }
}

export const updateMaintenanceRequest = async (req, res) => {
  try {
    const keys = fields.filter(f => f in req.body)
    if (!keys.length) return res.status(400).json({ error: 'No valid fields to update' })
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')
    const { rows } = await pool.query(
      `UPDATE maintenance_requests SET ${sets} WHERE request_id = $${keys.length + 1} RETURNING *`,
      [...keys.map(k => req.body[k]), req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'Maintenance request not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
}

export const deleteMaintenanceRequest = async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM maintenance_requests WHERE request_id = $1', [req.params.id])
    if (!rowCount) return res.status(404).json({ error: 'Maintenance request not found' })
    res.status(204).end()
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}
