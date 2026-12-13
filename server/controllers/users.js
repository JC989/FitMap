
import { pool } from '../config/database.js'
import {
  isValidId,
  isValidBody,
  isValidString
} from '../utils/validation.js'

const publicColumns =
  'user_id, municipal_id, role, username, email, created_at'

const fields = ['username', 'email']

const handleError = (res, error) => {
  if (error.code === '23505') {
    return res.status(409).json({
      error: 'Username or email is already taken'
    })
  }

  if (error.code === '23503') {
    return res.status(409).json({
      error: 'Account has associated records and cannot be deleted'
    })
  }

  if (['23502', '23514', '22P02', '22001', '22003']
      .includes(error.code)) {
    return res.status(400).json({
      error: 'Invalid user data'
    })
  }

  console.error('User account error:', error)

  return res.status(500).json({
    error: 'Internal server error'
  })
}

export const getUsers = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${publicColumns}
       FROM users
       ORDER BY user_id`
    )

    res.status(200).json(rows)
  } catch (error) {
    return handleError(res, error)
  }
}

export const getUserById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid user ID'
      })
    }

    const { rows } = await pool.query(
      `SELECT ${publicColumns}
       FROM users
       WHERE user_id = $1`,
      [req.user.user_id]
    )

    if (!rows.length) {
      return res.status(404).json({
        error: 'User not found'
      })
    }

    res.status(200).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const updateUser = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid user ID'
      })
    }

    if (!isValidBody(req.body)) {
      return res.status(400).json({
        error: 'Invalid request body'
      })
    }

    const protectedFields = [
      'user_id',
      'role',
      'municipal_id',
      'password',
      'password_hash',
      'created_at'
    ]

    if (protectedFields.some(field =>
      Object.hasOwn(req.body, field)
    )) {
      return res.status(403).json({
        error: 'Protected account fields cannot be modified'
      })
    }

    const data = {}

    if (Object.hasOwn(req.body, 'username')) {
      if (!isValidString(req.body.username, 50)) {
        return res.status(400).json({
          error: 'Invalid username'
        })
      }

      data.username = req.body.username.trim()
    }

    if (Object.hasOwn(req.body, 'email')) {
      if (
        !isValidString(req.body.email, 255) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          req.body.email.trim()
        )
      ) {
        return res.status(400).json({
          error: 'Invalid email address'
        })
      }

      data.email = req.body.email.trim().toLowerCase()
    }

    const keys = fields.filter(field =>
      Object.hasOwn(data, field)
    )

    if (!keys.length) {
      return res.status(400).json({
        error: 'No valid fields to update'
      })
    }

    const sets = keys.map(
      (key, i) => `${key} = $${i + 1}`
    ).join(', ')

    const { rows } = await pool.query(
      `UPDATE users
       SET ${sets}
       WHERE user_id = $${keys.length + 1}
       RETURNING ${publicColumns}`,
      [
        ...keys.map(key => data[key]),
        req.user.user_id
      ]
    )

    if (!rows.length) {
      return res.status(404).json({
        error: 'User not found'
      })
    }

    res.status(200).json(rows[0])
  } catch (error) {
    return handleError(res, error)
  }
}

export const deleteUser = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid user ID'
      })
    }

    const { rowCount } = await pool.query(
      'DELETE FROM users WHERE user_id = $1',
      [req.user.user_id]
    )

    if (!rowCount) {
      return res.status(404).json({
        error: 'User not found'
      })
    }

    req.session.destroy(error => {
      if (error) {
        console.error('Session cleanup failed:', error)
      }

      res.clearCookie('fitmap.sid', { path: '/' })
      res.status(204).end()
    })
  } catch (error) {
    return handleError(res, error)
  }
}
