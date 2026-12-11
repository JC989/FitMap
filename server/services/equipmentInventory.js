// Data-only inventory queries: plain values in, rows out, no req/res.
import { pool } from '../config/database.js'

// One gym's equipment, with each type's name and category
export const findInventoryByGym = async (gymId) => {
  const { rows } = await pool.query(
    `SELECT ei.*, et.name, et.category
     FROM equipment_inventory ei
     JOIN equipment_types et ON et.equipment_type_id = ei.equipment_type_id
     WHERE ei.gym_id = $1
     ORDER BY et.name`, [gymId])
  return rows
}
