// Data-only review queries: plain values in, rows out, no req/res.
import { pool } from '../config/database.js'

// One gym's reviews with the reviewer's username, newest first
export const findReviewsByGym = async (gymId) => {
  const { rows } = await pool.query(
    `SELECT r.*, u.username
     FROM reviews_and_ratings r
     JOIN users u ON u.user_id = r.user_id
     WHERE r.gym_id = $1
     ORDER BY r.created_at DESC`, [gymId])
  return rows
}
