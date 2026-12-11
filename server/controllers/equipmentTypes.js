import { pool } from '../config/database.js'
import { findEquipmentTypes } from '../services/equipmentTypes.js'

const fields = ['name', 'category']

export const getEquipmentTypes = async (req, res) => {
  try {
    const rows = await findEquipmentTypes()
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getEquipmentTypeById = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM equipment_types WHERE equipment_type_id = $1', [req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'Equipment type not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const createEquipmentType = async (req, res) => {
  try {
    const keys = fields.filter(f => f in req.body)
    const { rows } = await pool.query(
      `INSERT INTO equipment_types (${keys.join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})
       RETURNING *`, keys.map(k => req.body[k]))
    res.status(201).json(rows[0])
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'An equipment type with that name already exists' })
    res.status(400).json({ error: error.message })
  }
}

export const updateEquipmentType = async (req, res) => {
  try {
    const keys = fields.filter(f => f in req.body)
    if (!keys.length) return res.status(400).json({ error: 'No valid fields to update' })
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')
    const { rows } = await pool.query(
      `UPDATE equipment_types SET ${sets} WHERE equipment_type_id = $${keys.length + 1} RETURNING *`,
      [...keys.map(k => req.body[k]), req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'Equipment type not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'An equipment type with that name already exists' })
    res.status(400).json({ error: error.message })
  }
}

export const deleteEquipmentType = async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM equipment_types WHERE equipment_type_id = $1', [req.params.id])
    if (!rowCount) return res.status(404).json({ error: 'Equipment type not found' })
    res.status(204).end()
  } catch (error) {
    if (error.code === '23503') return res.status(409).json({ error: 'Equipment type is still in a gym inventory; remove it there first' })
    res.status(500).json({ error: error.message })
  }
}
