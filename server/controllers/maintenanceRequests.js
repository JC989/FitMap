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

// A city's repair queue: every request not resolved yet, oldest first
export const getRepairQueue = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT mr.request_id, g.name AS gym, et.name AS equipment, ei.condition,
              mr.status, mr.description, rep.username AS reported_by,
              mr.created_at, mr.scheduled_for,
              CURRENT_DATE - mr.created_at::date AS days_open
       FROM maintenance_requests mr
       JOIN outdoor_gyms g         ON g.gym_id = mr.gym_id
       JOIN equipment_types et     ON et.equipment_type_id = mr.equipment_type_id
       JOIN equipment_inventory ei ON ei.gym_id = mr.gym_id AND ei.equipment_type_id = mr.equipment_type_id
       JOIN users rep              ON rep.user_id = mr.reported_by
       WHERE g.municipal_id = $1 AND mr.status <> 'resolved'
       ORDER BY mr.created_at`,
      [req.params.id])
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

// Mark a repair done AND set that equipment back to 'good', in one transaction,
// so either both updates are saved or neither is
export const resolveMaintenanceRequest = async (req, res) => {
  // A transaction needs every query on the same connection, so take one client from the pool
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const { rows } = await client.query(
      `UPDATE maintenance_requests
       SET status = 'resolved', resolved_at = now()
       WHERE request_id = $1 AND status <> 'resolved'
       RETURNING *`,
      [req.params.id])

    if (!rows.length) {
      await client.query('ROLLBACK')
      const existing = await pool.query('SELECT 1 FROM maintenance_requests WHERE request_id = $1', [req.params.id])
      return existing.rows.length
        ? res.status(409).json({ error: 'Maintenance request is already resolved' })
        : res.status(404).json({ error: 'Maintenance request not found' })
    }

    const request = rows[0]
    const { rows: inventory } = await client.query(
      `UPDATE equipment_inventory
       SET condition = 'good', last_updated = now()
       WHERE gym_id = $1 AND equipment_type_id = $2
       RETURNING *`,
      [request.gym_id, request.equipment_type_id])

    await client.query('COMMIT')
    res.status(200).json({ request, equipment: inventory[0] })
  } catch (error) {
    await client.query('ROLLBACK')
    res.status(500).json({ error: error.message })
  } finally {
    client.release() // always give the connection back to the pool
  }
}
