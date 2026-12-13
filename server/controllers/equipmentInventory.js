import { isValidId, isValidBody } from '../utils/validation.js'
import { handleControllerError } from '../utils/controllerError.js'
import { pool } from '../config/database.js'
import { findInventoryByGym } from '../services/equipmentInventory.js'

const fields = ['quantity', 'condition', 'last_updated']

const validConditions = [
  'good',
  'fair',
  'needs_repair',
  'out_of_service'
]

const validateInventoryFields = (body) => {
  if (Object.hasOwn(body, 'quantity')) {
    if (
      !Number.isInteger(body.quantity) ||
      body.quantity < 0 ||
      body.quantity > 2147483647
    ) {
      return 'Quantity must be a nonnegative integer'
    }
  }

  if (
    Object.hasOwn(body, 'condition') &&
    body.condition !== null &&
    !validConditions.includes(body.condition)
  ) {
    return 'Invalid equipment condition'
  }

  if (
    Object.hasOwn(body, 'last_updated') &&
    body.last_updated !== null
  ) {
    if (
      typeof body.last_updated !== 'string' ||
      !Number.isFinite(Date.parse(body.last_updated))
    ) {
      return 'Invalid last_updated timestamp'
    }
  }

  return null
}



export const getInventory = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM equipment_inventory ORDER BY gym_id, equipment_type_id')
    res.status(200).json(rows)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

// GET /api/gyms/:id/equipment: one gym's equipment, with each type's name and category
export const getInventoryByGym = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid gym ID'
      })
    }

    const rows = await findInventoryByGym(req.params.id)
    res.status(200).json(rows)
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export const getInventoryItem = async (req, res) => {
  try {
    if (
      !isValidId(req.params.gymId) ||
      !isValidId(req.params.equipmentTypeId)
    ) {
      return res.status(400).json({
        error: 'Invalid inventory IDs'
      })
    }

    const { rows } = await pool.query(
      'SELECT * FROM equipment_inventory WHERE gym_id = $1 AND equipment_type_id = $2',
      [req.params.gymId, req.params.equipmentTypeId])
    if (!rows.length) return res.status(404).json({ error: 'Inventory item not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export const createInventoryItem = async (req, res) => {
  try {
    if (req.user.municipal_id == null) {
      return res.status(403).json({
          error: 'No municipality assigned'
      })
    }

    if (!isValidBody(req.body)) {
      return res.status(400).json({
        error: 'Invalid request body'
      })
    }

    if (
      !isValidId(req.body.gym_id) ||
      !isValidId(req.body.equipment_type_id)
    ) {
      return res.status(400).json({
        error: 'Valid gym and equipment type IDs are required'
      })
    }

    const validationError = validateInventoryFields(req.body)

    if (validationError) {
      return res.status(400).json({
        error: validationError
      })
    }
    // Here the ids come from the body, since they are the new row's key
    const keys = ['gym_id', 'equipment_type_id', ...fields].filter(f => f in req.body)
    const { rows } = await pool.query(
    `INSERT INTO equipment_inventory (${keys.join(', ')})
     SELECT ${keys.map((_, i) => `$${i + 1}`).join(', ')}
     WHERE EXISTS (
         SELECT 1 FROM outdoor_gyms
         WHERE gym_id = $${keys.length + 1}
         AND municipal_id = $${keys.length + 2}
     )
     RETURNING *`,
    [
        ...keys.map(k => req.body[k]),
        req.body.gym_id,
        req.user.municipal_id
    ]
)

if (!rows.length) {
    return res.status(404).json({
        error: 'Gym not found in your municipality'
    })
}
    res.status(201).json(rows[0])
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'This gym already lists that equipment type; update it instead' })
    if (error.code === '23503') return res.status(400).json({ error: 'gym_id or equipment_type_id does not exist' })
    return handleControllerError(res, error)
  }
}

export const updateInventoryItem = async (req, res) => {
  try {
    if (
      !isValidId(req.params.gymId) ||
      !isValidId(req.params.equipmentTypeId)
    ) {
      return res.status(400).json({
        error: 'Invalid inventory IDs'
      })
    }
    const municipalId = req.user.municipal_id

    if (!municipalId) {
      return res.status(403).json({
        error: 'No municipality assigned'
        })
      }

      if (!isValidBody(req.body)) {
        return res.status(400).json({
          error: 'Invalid request body'
        })
      }

      const validationError = validateInventoryFields(req.body)

      if (validationError) {
        return res.status(400).json({
          error: validationError
        })
      }


    const keys = fields.filter(f => f in req.body)
    if (!keys.length) return res.status(400).json({ error: 'No valid fields to update' })
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')
    const n = keys.length
    const { rows } = await pool.query(
    `UPDATE equipment_inventory SET ${sets}
    WHERE gym_id = $${n + 1}
    AND equipment_type_id = $${n + 2}
    AND EXISTS (
      SELECT 1 FROM outdoor_gyms
      WHERE outdoor_gyms.gym_id = equipment_inventory.gym_id
      AND outdoor_gyms.municipal_id = $${n + 3}
    )
    RETURNING *`,
  [...keys.map(k => req.body[k]), req.params.gymId,
   req.params.equipmentTypeId, municipalId])
    if (!rows.length) return res.status(404).json({ error: 'Inventory item not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    return handleControllerError(res, error)
  }
}

export const deleteInventoryItem = async (req, res) => {
  try {
    if (
      !isValidId(req.params.gymId) ||
      !isValidId(req.params.equipmentTypeId)
    ) {
      return res.status(400).json({
        error: 'Invalid inventory IDs'
      })
    }

    const municipalId = req.user.municipal_id

    if (!municipalId) {
      return res.status(403).json({
        error: 'No municipality assigned'
        })
      }
    const { rowCount } = await pool.query(
  `DELETE FROM equipment_inventory
   WHERE gym_id = $1
   AND equipment_type_id = $2
   AND EXISTS (
     SELECT 1 FROM outdoor_gyms
     WHERE outdoor_gyms.gym_id = equipment_inventory.gym_id
     AND outdoor_gyms.municipal_id = $3
   )`,
  [req.params.gymId, req.params.equipmentTypeId, municipalId])
    if (!rowCount) return res.status(404).json({ error: 'Inventory item not found' })
    res.status(204).end()
  } catch (error) {
    if (error.code === '23503') return res.status(409).json({ error: 'This equipment has maintenance requests; delete those first' })
    return handleControllerError(res, error)
  }
}
