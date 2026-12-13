import { pool } from '../config/database.js';

// Check whether the user is authenticated
export const requireAuth = async (req, res, next) => {
  if (!req.session?.userId) {
    return res.status(401).json({
      error: 'Login required'
    });
  }

  try {
    const { rows } = await pool.query(
      `SELECT user_id, username, email, role, municipal_id
       FROM users WHERE user_id = $1`,
      [req.session.userId]
    );

    if (!rows.length) {
      return res.status(401).json({
        error: 'Session no longer valid'
      });
    }

    req.user = rows[0];
    next();
  } catch (error) {
    next(error);
  }
};

// Check whether the user has the required role
export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Login required'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Insufficient permissions'
      });
    }

    next();
  };

};

// Ensure users can only access their own account
export const requireSelf = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      error: 'Login required'
    });
  }

  if (String(req.user.user_id) !== String(req.params.id)) {
    return res.status(403).json({
      error: 'You can only access your own account'
    });
  }

  next();
};