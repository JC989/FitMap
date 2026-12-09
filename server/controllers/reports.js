import { pool } from '../config/database.js'

//FitMap's commission from completed trainer sessions, per month
export const getCommissionReport = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT TO_CHAR(DATE_TRUNC('month', session_start), 'YYYY-MM') AS month,
              COUNT(*)::int             AS sessions,
              SUM(price)::float         AS trainer_revenue,
              SUM(platform_fee)::float  AS fitmap_commission
       FROM trainer_bookings
       WHERE status = 'completed'
       GROUP BY DATE_TRUNC('month', session_start)
       ORDER BY month`)
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

// What each business has paid for promotions
export const getPromotionRevenueReport = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.username AS business,
              COUNT(*)::int      AS promotions,
              SUM(p.fee)::float  AS total_paid,
              (COUNT(*) FILTER (WHERE CURRENT_DATE BETWEEN p.start_date AND p.end_date))::int AS running_now
       FROM promotions p
       JOIN users u ON u.user_id = p.business_id
       GROUP BY u.username
       ORDER BY total_paid DESC`)
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

// Cities by plan tier, with how many gyms they list and how many are featured
export const getPlanTierReport = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT m.plan_tier,
              COUNT(DISTINCT m.municipal_id)::int                   AS cities,
              COUNT(g.gym_id)::int                                  AS gyms,
              (COUNT(g.gym_id) FILTER (WHERE g.is_featured))::int   AS featured_gyms
       FROM municipal_entities m
       LEFT JOIN outdoor_gyms g ON g.municipal_id = m.municipal_id
       GROUP BY m.plan_tier
       ORDER BY cities DESC`)
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

//Equipment by city: how many units of each type exist and how many are broken
export const getEquipmentDemandReport = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT g.city, et.name AS equipment,
              SUM(ei.quantity)::int AS total_units,
              COALESCE(SUM(ei.quantity) FILTER (WHERE ei.condition IN ('needs_repair', 'out_of_service')), 0)::int AS broken_units
       FROM equipment_inventory ei
       JOIN outdoor_gyms g     ON g.gym_id = ei.gym_id
       JOIN equipment_types et ON et.equipment_type_id = ei.equipment_type_id
       GROUP BY g.city, et.name
       ORDER BY g.city, total_units DESC`)
    res.status(200).json(rows)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}
// Turns one value into a safe CSV cell: wraps it in quotes if it has a comma, quote or line break,
// and doubles any quotes inside, so Excel reads it as one cell
const toCsvCell = (value) => {
  if (value === null || value === undefined) return ''
  const text = value instanceof Date ? value.toISOString() : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

// One row per gym with everything an admin would want, downloaded as a .csv that opens in Excel
export const exportGymsCsv = async (req, res) => {
  try {
    const { rows, fields } = await pool.query(
      `SELECT g.gym_id, g.name, g.street_address, g.city, g.state, g.zip_code,
              m.name AS municipality, m.plan_tier,
              g.wheelchair_accessible, g.is_featured,
              (SELECT STRING_AGG(ei.quantity || ' x ' || et.name || ' (' || ei.condition || ')', '; ' ORDER BY et.name)
                 FROM equipment_inventory ei
                 JOIN equipment_types et ON et.equipment_type_id = ei.equipment_type_id
                WHERE ei.gym_id = g.gym_id)                              AS equipment,
              (SELECT ROUND(AVG(r.rating), 1) FROM reviews_and_ratings r
                WHERE r.gym_id = g.gym_id)                               AS avg_rating,
              (SELECT COUNT(*) FROM reviews_and_ratings r
                WHERE r.gym_id = g.gym_id)                               AS review_count,
              (SELECT COUNT(*) FROM maintenance_requests mr
                WHERE mr.gym_id = g.gym_id AND mr.status <> 'resolved')  AS open_repairs
       FROM outdoor_gyms g
       JOIN municipal_entities m ON m.municipal_id = g.municipal_id
       ORDER BY m.name, g.name`)

    const header = fields.map(f => f.name).join(',')
    const lines = rows.map(row => fields.map(f => toCsvCell(row[f.name])).join(','))
    const csv = [header, ...lines].join('\r\n')
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="fitmap-gyms.csv"')
    res.status(200).send('﻿' + csv)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}
