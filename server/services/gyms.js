// Data-only gym queries: plain values in, rows out, no req/res.
// Shared by the REST controllers and the chatbot's tools.
import { pool } from '../config/database.js'

// One gym, or null if the id doesn't exist
export const findGymById = async (gymId) => {
  const { rows } = await pool.query('SELECT * FROM outdoor_gyms WHERE gym_id = $1', [gymId])
  return rows[0] ?? null
}

// Every gym for the map pins, featured gyms first, then highest rated
export const findGymsForMap = async () => {
  const { rows } = await pool.query(
    `SELECT g.gym_id, g.name, g.latitude, g.longitude, g.city, g.state,
            g.wheelchair_accessible, g.is_featured,
            ROUND(AVG(r.rating), 1)::float AS avg_rating,
            COUNT(r.rating)::int           AS review_count
     FROM outdoor_gyms g
     LEFT JOIN reviews_and_ratings r ON r.gym_id = g.gym_id
     GROUP BY g.gym_id
     ORDER BY g.is_featured DESC, avg_rating DESC NULLS LAST`)
  return rows
}

// Gyms within radius km of a point, closest first
export const findGymsNearby = async (lat, lng, radius = 5) => {
  const { rows } = await pool.query(
    `SELECT *
     FROM (
      SELECT g.gym_id, g.name, g.street_address, g.city, g.latitude, g.longitude,
      ROUND((6371 * ACOS(LEAST(1,
      COS(RADIANS($1)) * COS(RADIANS(g.latitude)) *
      COS(RADIANS(g.longitude) - RADIANS($2)) +
      SIN(RADIANS($1)) * SIN(RADIANS(g.latitude))
      )))::numeric, 2)::float AS distance_km
      FROM outdoor_gyms g
    ) AS nearby
    WHERE distance_km <= $3
    ORDER BY distance_km;`,
    [lat, lng, radius])
  return rows
}

// Gyms with a usable (good/fair) piece of the named equipment, optionally wheelchair accessible only
export const findGymsByEquipment = async (equipment, accessibleOnly = false) => {
  const { rows } = await pool.query(
    `SELECT g.gym_id, g.name, g.city, et.name AS equipment, ei.quantity, ei.condition
     FROM outdoor_gyms g
     JOIN equipment_inventory ei ON ei.gym_id = g.gym_id
     JOIN equipment_types et     ON et.equipment_type_id = ei.equipment_type_id
     WHERE LOWER(et.name) = LOWER($1)
       AND ei.condition IN ('good', 'fair')
       AND ($2::boolean IS NOT TRUE OR g.wheelchair_accessible)
     ORDER BY g.name`,
    [equipment, accessibleOnly])
  return rows
}

export const searchGyms = async (city, name) => {
  const { rows } = await pool.query(
    `SELECT gym_id, name, street_address, city, state, latitude, longitude, wheelchair_accessible
     FROM outdoor_gyms
     WHERE ($1::text IS NULL OR city ILIKE '%' || $1 || '%')
       AND ($2::text IS NULL OR name ILIKE '%' || $2 || '%')
     ORDER BY name`,
    [city ?? null, name ?? null])
  return rows
}
