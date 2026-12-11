// Data-only equipment type queries: plain values in, rows out, no req/res.
import { pool } from '../config/database.js'

// Every equipment type (the chatbot uses this to map "pull up bar" to the exact name)
export const findEquipmentTypes = async () => {
  const { rows } = await pool.query('SELECT * FROM equipment_types ORDER BY equipment_type_id')
  return rows
}
