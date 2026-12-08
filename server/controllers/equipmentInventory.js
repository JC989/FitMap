import { pool } from '../config/database.js'

const fields = ['quantity', 'condition', 'last_updated']

export const getInventory = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM equipment_inventory ORDER BY gym_id, equipment_type_id')
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

// GET /api/gyms/:id/equipment: one gym's equipment, with each type's name and category
export const getInventoryByGym = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT ei.*, et.name, et.category
       FROM equipment_inventory ei
       JOIN equipment_types et ON et.equipment_type_id = ei.equipment_type_id
       WHERE ei.gym_id = $1
       ORDER BY et.name`, [req.params.id])
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getInventoryItem = async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM equipment_inventory WHERE gym_id = $1 AND equipment_type_id = $2',
      [req.params.gymId, req.params.equipmentTypeId])
    if (!rows.length) return res.status(404).json({ error: 'Inventory item not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const createInventoryItem = async (req, res) => {
  try {
    // Here the ids come from the body, since they are the new row's key
    const keys = ['gym_id', 'equipment_type_id', ...fields].filter(f => f in req.body)
    const { rows } = await pool.query(
      `INSERT INTO equipment_inventory (${keys.join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})
       RETURNING *`, keys.map(k => req.body[k]))
    res.status(201).json(rows[0])
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'This gym already lists that equipment type; update it instead' })
    if (error.code === '23503') return res.status(400).json({ error: 'gym_id or equipment_type_id does not exist' })
    res.status(400).json({ error: error.message })
  }
}

export const updateInventoryItem = async (req, res) => {
  try {
    const keys = fields.filter(f => f in req.body)
    if (!keys.length) return res.status(400).json({ error: 'No valid fields to update' })
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')
    const n = keys.length
    const { rows } = await pool.query(
      `UPDATE equipment_inventory SET ${sets}
       WHERE gym_id = $${n + 1} AND equipment_type_id = $${n + 2} RETURNING *`,
      [...keys.map(k => req.body[k]), req.params.gymId, req.params.equipmentTypeId])
    if (!rows.length) return res.status(404).json({ error: 'Inventory item not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
}

export const deleteInventoryItem = async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM equipment_inventory WHERE gym_id = $1 AND equipment_type_id = $2',
      [req.params.gymId, req.params.equipmentTypeId])
    if (!rowCount) return res.status(404).json({ error: 'Inventory item not found' })
    res.status(204).end()
  } catch (error) {
    if (error.code === '23503') return res.status(409).json({ error: 'This equipment has maintenance requests; delete those first' })
    res.status(500).json({ error: error.message })
  }
}
