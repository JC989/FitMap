
import { pool } from '../config/database.js'
import { isValidId } from '../utils/validation.js'

const handleError = (res, error) => {
  console.error('Report error:', error)

  return res.status(500).json({
    error: 'Internal server error'
  })
}

const getMunicipalityScope = (user) => {
  if (user?.role === 'developer') {
    return {
      clause: '',
      params: []
    }
  }

  if (user?.role === 'municipal_admin' &&
      isValidId(user.municipal_id)) {
    return {
      clause: 'WHERE g.municipal_id = $1',
      params: [user.municipal_id]
    }
  }

  return null
}

// FitMap's commission from completed trainer sessions
export const getCommissionReport = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT TO_CHAR(DATE_TRUNC('month', session_start), 'YYYY-MM') AS month,
              COUNT(*)::int AS sessions,
              SUM(price)::float AS trainer_revenue,
              SUM(platform_fee)::float AS fitmap_commission
       FROM trainer_bookings
       WHERE status = 'completed'
       GROUP BY DATE_TRUNC('month', session_start)
       ORDER BY month`
    )

    res.status(200).json(rows)
  } catch (error) {
    return handleError(res, error)
  }
}

// What each business has paid for promotions
export const getPromotionRevenueReport = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.username AS business,
              COUNT(*)::int AS promotions,
              SUM(p.fee)::float AS total_paid,
              (COUNT(*) FILTER (
                WHERE CURRENT_DATE BETWEEN p.start_date AND p.end_date
              ))::int AS running_now
       FROM promotions p
       JOIN users u ON u.user_id = p.business_id
       GROUP BY u.username
       ORDER BY total_paid DESC`
    )

    res.status(200).json(rows)
  } catch (error) {
    return handleError(res, error)
  }
}

// Cities by plan tier
export const getPlanTierReport = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT m.plan_tier,
              COUNT(DISTINCT m.municipal_id)::int AS cities,
              COUNT(g.gym_id)::int AS gyms,
              (COUNT(g.gym_id) FILTER (
                WHERE g.is_featured
              ))::int AS featured_gyms
       FROM municipal_entities m
       LEFT JOIN outdoor_gyms g
         ON g.municipal_id = m.municipal_id
       GROUP BY m.plan_tier
       ORDER BY cities DESC`
    )

    res.status(200).json(rows)
  } catch (error) {
    return handleError(res, error)
  }
}

// Equipment demand restricted by municipality
export const getEquipmentDemandReport = async (req, res) => {
  try {
    const scope = getMunicipalityScope(req.user)

    if (!scope) {
      return res.status(403).json({
        error: 'Report access denied'
      })
    }

    const { rows } = await pool.query(
      `SELECT g.city, et.name AS equipment,
              SUM(ei.quantity)::int AS total_units,
              COALESCE(
                SUM(ei.quantity) FILTER (
                  WHERE ei.condition IN (
                    'needs_repair', 'out_of_service'
                  )
                ), 0
              )::int AS broken_units
       FROM equipment_inventory ei
       JOIN outdoor_gyms g
         ON g.gym_id = ei.gym_id
       JOIN equipment_types et
         ON et.equipment_type_id = ei.equipment_type_id
       ${scope.clause}
       GROUP BY g.city, et.name
       ORDER BY g.city, total_units DESC`,
      scope.params
    )

    res.status(200).json(rows)
  } catch (error) {
    return handleError(res, error)
  }
}

// Escape CSV values and neutralize spreadsheet formulas
const toCsvCell = (value) => {
  if (value === null || value === undefined) {
    return ''
  }

  let text = value instanceof Date
    ? value.toISOString()
    : String(value)

  if (typeof value === 'string' &&
      (/^[\s\uFEFF]*[=+\-@＝＋－＠]/u.test(text) ||
       /^[\t\r\n]/.test(text))) {
    text = "'" + text
  }

  return /[",\r\n]/.test(text)
    ? `"${text.replace(/"/g, '""')}"`
    : text
}

// Export gym data restricted by municipality
export const exportGymsCsv = async (req, res) => {
  try {
    const scope = getMunicipalityScope(req.user)

    if (!scope) {
      return res.status(403).json({
        error: 'Report access denied'
      })
    }

    const { rows, fields } = await pool.query(
      `SELECT g.gym_id, g.name, g.street_address,
              g.city, g.state, g.zip_code,
              m.name AS municipality, m.plan_tier,
              g.wheelchair_accessible, g.is_featured,
              (
                SELECT STRING_AGG(
                  ei.quantity || ' x ' || et.name ||
                  ' (' || ei.condition || ')',
                  '; ' ORDER BY et.name
                )
                FROM equipment_inventory ei
                JOIN equipment_types et
                  ON et.equipment_type_id = ei.equipment_type_id
                WHERE ei.gym_id = g.gym_id
              ) AS equipment,
              (
                SELECT ROUND(AVG(r.rating), 1)
                FROM reviews_and_ratings r
                WHERE r.gym_id = g.gym_id
              ) AS avg_rating,
              (
                SELECT COUNT(*)
                FROM reviews_and_ratings r
                WHERE r.gym_id = g.gym_id
              ) AS review_count,
              (
                SELECT COUNT(*)
                FROM maintenance_requests mr
                WHERE mr.gym_id = g.gym_id
                AND mr.status <> 'resolved'
              ) AS open_repairs
       FROM outdoor_gyms g
       JOIN municipal_entities m
         ON m.municipal_id = g.municipal_id
       ${scope.clause}
       ORDER BY m.name, g.name`,
      scope.params
    )

    const header = fields.map(f => f.name).join(',')

    const lines = rows.map(row =>
      fields.map(f => toCsvCell(row[f.name])).join(',')
    )

    const csv = [header, ...lines].join('\r\n')

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="fitmap-gyms.csv"'
    )
    res.setHeader('Cache-Control', 'no-store')

    res.status(200).send(csv)
  } catch (error) {
    return handleError(res, error)
  }
}
