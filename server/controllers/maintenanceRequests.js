import { pool } from '../config/database.js'

const isValidId = (value) => {
  if (
    typeof value !== 'number' &&
    typeof value !== 'string'
  ) {
    return false
  }

  if (
    typeof value === 'string' &&
    !/^\d+$/.test(value)
  ) {
    return false
  }

  const id = Number(value)

  return (
    Number.isInteger(id) &&
    id > 0 &&
    id <= 2147483647
  )
}


export const getMaintenanceRequests = async (req, res) => {
  try {
    const { user_id, role, municipal_id } = req.user

    let sql = 'SELECT * FROM maintenance_requests'
    let params = []

    if (role === 'developer') {
      // Developers can view all maintenance requests
    } else if (role === 'municipal_admin') {
      if (municipal_id == null) {
        return res.status(403).json({
          error: 'No municipality assigned'
        })
      }

      sql += ` WHERE EXISTS (
        SELECT 1 FROM outdoor_gyms
        WHERE outdoor_gyms.gym_id = maintenance_requests.gym_id
        AND outdoor_gyms.municipal_id = $1
      )`

      params = [municipal_id]
    } else {
      sql += ' WHERE reported_by = $1'
      params = [user_id]
    }

    sql += ' ORDER BY created_at DESC'

    const { rows } = await pool.query(sql, params)
    res.status(200).json(rows)
  } catch (error) {
    console.error('Maintenance request error:', error)
res.status(500).json({ error: 'Internal server error' })
  }
}

export const getMaintenanceRequestById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
  return res.status(400).json({
    error: 'Invalid maintenance request ID'
  })
}

    const { user_id, role, municipal_id } = req.user

    let sql = 'SELECT * FROM maintenance_requests WHERE request_id = $1'
    let params = [req.params.id]

    if (role === 'developer') {
      // Developers can view any maintenance request
    } else if (role === 'municipal_admin') {
      if (municipal_id == null) {
        return res.status(403).json({
          error: 'No municipality assigned'
        })
      }

      sql += ` AND EXISTS (
        SELECT 1 FROM outdoor_gyms
        WHERE outdoor_gyms.gym_id = maintenance_requests.gym_id
        AND outdoor_gyms.municipal_id = $2
      )`

      params.push(municipal_id)
    } else {
      sql += ' AND reported_by = $2'
      params.push(user_id)
    }

    const { rows } = await pool.query(sql, params)

    if (!rows.length) {
      return res.status(404).json({
        error: 'Maintenance request not found'
      })
    }

    res.status(200).json(rows[0])
  } catch (error) {
    console.error('Maintenance request error:', error)
res.status(500).json({ error: 'Internal server error' })
  }
}

export const createMaintenanceRequest = async (req, res) => {
  try {
    if (
  !req.body ||
  typeof req.body !== 'object' ||
  Array.isArray(req.body)
) {
  return res.status(400).json({
    error: 'Invalid request body'
  })
}

if (
  !isValidId(req.body.gym_id) ||
  !isValidId(req.body.equipment_type_id)
) {
  return res.status(400).json({
    error: 'Valid gym_id and equipment_type_id are required'
  })
}

if (
  'description' in req.body &&
  req.body.description !== null &&
  typeof req.body.description !== 'string'
) {
  return res.status(400).json({
    error: 'Description must be a string or null'
  })
}

const allowedFields = ['gym_id', 'equipment_type_id', 'description']

const data = {
  ...Object.fromEntries(
    allowedFields
      .filter(f => f in req.body)
      .map(f => [f, req.body[f]])
  ),
  reported_by: req.user.user_id
}

const keys = Object.keys(data)
    const { rows } = await pool.query(
      `INSERT INTO maintenance_requests (${keys.join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})
       RETURNING *`, keys.map(k => data[k]))
    res.status(201).json(rows[0])
  } catch (error) {
    if (error.code === '23503') return res.status(400).json({ error: 'That gym does not list that equipment type, or the user does not exist' })
    if (['23502', '22P02', '23514', '22003'].includes(error.code)) {
  return res.status(400).json({
    error: 'Invalid maintenance request data'
  })
}

console.error('Maintenance creation error:', error)
res.status(500).json({ error: 'Internal server error' })
  }
}

export const updateMaintenanceRequest = async (req, res) => {
  try {
    const { municipal_id } = req.user

    if (municipal_id == null) {
      return res.status(403).json({ error: 'No municipality assigned' })
    }

    if (!isValidId(req.params.id)) {
  return res.status(400).json({
    error: 'Invalid maintenance request ID'
  })
}


    if (
  !req.body ||
  typeof req.body !== 'object' ||
  Array.isArray(req.body)
) {
  return res.status(400).json({
    error: 'Invalid request body'
  })
}

if (
  'description' in req.body &&
  req.body.description !== null &&
  typeof req.body.description !== 'string'
) {
  return res.status(400).json({
    error: 'Description must be a string or null'
  })
}





    const allowedFields = ['description']
    const keys = allowedFields.filter(f => f in req.body)
    if (!keys.length) return res.status(400).json({ error: 'No valid fields to update' })
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ')
    const { rows } = await pool.query(
  `UPDATE maintenance_requests
   SET ${sets}
   WHERE request_id = $${keys.length + 1}
   AND EXISTS (
     SELECT 1 FROM outdoor_gyms
     WHERE outdoor_gyms.gym_id = maintenance_requests.gym_id
     AND outdoor_gyms.municipal_id = $${keys.length + 2}
   )
   RETURNING *`,
  [...keys.map(k => req.body[k]), req.params.id, municipal_id]
)
    if (!rows.length) return res.status(404).json({ error: 'Maintenance request not found' })
    res.status(200).json(rows[0])
  } catch (error) {
  if (['23502', '22P02', '23514', '22003'].includes(error.code)) {
    return res.status(400).json({
      error: 'Invalid maintenance update data'
    })
  }

  console.error('Maintenance update error:', error)
  res.status(500).json({ error: 'Internal server error' })
}
}

export const deleteMaintenanceRequest = async (req, res) => {
  try {
    const { municipal_id } = req.user

    if (municipal_id == null) {
      return res.status(403).json({ error: 'No municipality assigned' })
    }

    if (!isValidId(req.params.id)) {
  return res.status(400).json({
    error: 'Invalid maintenance request ID'
  })
}


    const { rowCount } = await pool.query(
      `DELETE FROM maintenance_requests
       WHERE request_id = $1
       AND EXISTS (
         SELECT 1 FROM outdoor_gyms
         WHERE outdoor_gyms.gym_id = maintenance_requests.gym_id
         AND outdoor_gyms.municipal_id = $2
       )`,
      [req.params.id, municipal_id]
    )

    if (!rowCount) return res.status(404).json({ error: 'Maintenance request not found' })

    res.status(204).end()
  } catch (error) {
    console.error('Maintenance request error:', error)
res.status(500).json({ error: 'Internal server error' })
  }
}

// A city's repair queue: every request not resolved yet, oldest first
export const getRepairQueue = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
  return res.status(400).json({
    error: 'Invalid municipality ID'
  })
}

    const { role, municipal_id } = req.user

    if (role === 'municipal_admin') {
      if (municipal_id == null) {
        return res.status(403).json({ error: 'No municipality assigned' })
      }

      if (String(municipal_id) !== String(req.params.id)) {
        return res.status(403).json({ error: 'Access denied to this municipality' })
      }
    }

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
    console.error('Maintenance request error:', error)
res.status(500).json({ error: 'Internal server error' })
  }
}


export const scheduleMaintenanceRequest = async (req, res) => {
  try {
    const { municipal_id } = req.user

    if (municipal_id == null) {
      return res.status(403).json({
        error: 'No municipality assigned'
      })
    }

    if (!isValidId(req.params.id)) {
  return res.status(400).json({
    error: 'Invalid maintenance request ID'
  })
}


    const { scheduled_for } = req.body ?? {}

    if (typeof scheduled_for !== 'string' || !scheduled_for.trim()) {
      return res.status(400).json({
        error: 'A scheduled repair date is required'
      })
    }

    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/.test(scheduled_for)) {
      return res.status(400).json({
        error: 'Scheduled date must include a valid ISO timestamp and timezone'
      })
    }


    const [year, month, day] = scheduled_for
    .slice(0, 10)
    .split('-')
    .map(Number)

    const calendarDate = new Date(0)
    calendarDate.setUTCFullYear(year, month - 1, day)

    if (
      calendarDate.getUTCFullYear() !== year ||
      calendarDate.getUTCMonth() !== month - 1 ||
      calendarDate.getUTCDate() !== day
    ) {
    return res.status(400).json({
      error: 'Invalid calendar date'
      })
    }

    const [hours, minutes, seconds] = scheduled_for
  .slice(11, 19)
  .split(':')
  .map(Number)

  if (hours > 23 || minutes > 59 || seconds > 59) {
    return res.status(400).json({
      error: 'Invalid clock time'
    })
  }

    const date = new Date(scheduled_for)

    if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
      return res.status(400).json({
        error: 'Please select a future date and time'
      })
    }

    const { rows } = await pool.query(
      `UPDATE maintenance_requests
       SET status = 'scheduled', scheduled_for = $1
       WHERE request_id = $2
       AND status IN ('open', 'scheduled')
       AND EXISTS (
         SELECT 1 FROM outdoor_gyms
         WHERE outdoor_gyms.gym_id = maintenance_requests.gym_id
         AND outdoor_gyms.municipal_id = $3
       )
       RETURNING *`,
      [date.toISOString(), req.params.id, municipal_id]
    )

    if (!rows.length) {
      return res.status(404).json({
        error: 'Maintenance request not found or cannot be scheduled'
      })
    }

    res.status(200).json(rows[0])
  } catch (error) {
    console.error('Scheduling failed:', error)
    res.status(500).json({
      error: 'Unable to schedule maintenance request'
    })
  }
}

// Mark a repair done AND set that equipment back to 'good', in one transaction,
// so either both updates are saved or neither is
export const resolveMaintenanceRequest = async (req, res) => {
  const { municipal_id, user_id } = req.user

  if (municipal_id == null) {
    return res.status(403).json({ error: 'No municipality assigned' })
    }

  if (!isValidId(req.params.id)) {
  return res.status(400).json({
    error: 'Invalid maintenance request ID'
  })
}


  // A transaction needs every query on the same connection, so take one client from the pool
  let client

  try {
    client = await pool.connect()
    await client.query('BEGIN')

    const { rows } = await client.query(
  `UPDATE maintenance_requests
   SET status = 'resolved', resolved_at = now(), handled_by = $3
   WHERE request_id = $1 AND status <> 'resolved'
   AND EXISTS (
     SELECT 1 FROM outdoor_gyms
     WHERE outdoor_gyms.gym_id = maintenance_requests.gym_id
     AND outdoor_gyms.municipal_id = $2
   )
   RETURNING *`,
  [req.params.id, municipal_id, user_id]
)

    if (!rows.length) {
      await client.query('ROLLBACK')

      const existing = await client.query(
  `SELECT 1 FROM maintenance_requests
   WHERE request_id = $1
   AND status = 'resolved'
   AND EXISTS (
     SELECT 1 FROM outdoor_gyms
     WHERE outdoor_gyms.gym_id = maintenance_requests.gym_id
     AND outdoor_gyms.municipal_id = $2
   )`,
  [req.params.id, municipal_id]
)
      return existing.rows.length
        ? res.status(409).json({ error: 'Maintenance request is already resolved' })
        : res.status(404).json({ error: 'Maintenance request not found' })
    }

    const request = rows[0]
    const { rows: inventory } = await client.query(
  `UPDATE equipment_inventory
   SET condition = 'good', last_updated = now()
   WHERE gym_id = $1 AND equipment_type_id = $2
   AND EXISTS (
     SELECT 1 FROM outdoor_gyms
     WHERE outdoor_gyms.gym_id = equipment_inventory.gym_id
     AND outdoor_gyms.municipal_id = $3
   )
   RETURNING *`,
  [request.gym_id, request.equipment_type_id, municipal_id]
)

if (!inventory.length) {
  await client.query('ROLLBACK')
  return res.status(404).json({ error: 'Equipment inventory not found' })
}
    await client.query('COMMIT')
    res.status(200).json({ request, equipment: inventory[0] })
  } catch (error) {
  if (client) {
    try {
      await client.query('ROLLBACK')
    } catch (rollbackError) {
      console.error('Rollback failed:', rollbackError)
      client.release(rollbackError)
      client = undefined
    }
  }

  console.error('Maintenance request error:', error)
res.status(500).json({ error: 'Internal server error' })
} finally {
  if (client) client.release()
}
}
