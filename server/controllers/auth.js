import bcrypt from 'bcrypt';
import { pool } from '../config/database.js';
import { isValidBody } from '../utils/validation.js';


const publicUser = (user) => ({
  user_id: user.user_id,
  username: user.username,
  email: user.email,
  role: user.role,
  municipal_id: user.municipal_id
});

// Register a new user
export const register = async (req, res) => {
  if (!isValidBody(req.body)) {
    return res.status(400).json({
      error: 'Invalid request body'
    });
  }

  const { username, email, password } = req.body;


  if (
    typeof username !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !username.trim() ||
    username.trim().length > 50 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    email.trim().length > 255 ||
    password.length < 12 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    return res.status(400).json({
      error: 'Invalid username, email, or password'
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);

    const { rows } = await pool.query(
      `INSERT INTO users
       (username, email, password_hash, role)
       VALUES ($1, $2, $3, 'visitor')
       RETURNING user_id, username, email, role, municipal_id`,
      [username.trim(), email.trim().toLowerCase(), passwordHash]
    );

    res.status(201).json({
      user: publicUser(rows[0])
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: 'Username or email already exists'
      });
    }

    res.status(500).json({
      error: 'Registration failed'
    });
  }
};

// Log in an existing user
export const login = async (req, res, next) => {
  if (!isValidBody(req.body)) {
    return res.status(400).json({
      error: 'Invalid request body'
    });
  }

  const { email, password } = req.body;

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !email.trim() ||
    email.trim().length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    !password.length ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    return res.status(400).json({
      error: 'Invalid credentials'
    });
  }

  try {
    const { rows } = await pool.query(
      `SELECT user_id, username, email, role,
        municipal_id, password_hash
 FROM users
 WHERE LOWER(email) = $1`,
      [email.trim().toLowerCase()]
    );

    const user = rows[0];

    const valid = user &&
      await bcrypt.compare(password, user.password_hash);

    if (!valid) {
      return res.status(401).json({
        error: 'Invalid credentials'
      });
    }

    req.session.regenerate((err) => {
      if (err) return next(err);

      req.session.userId = user.user_id;

      req.session.save((err) => {
        if (err) return next(err);

        res.json({
          user: publicUser(user)
        });
      });
    });
  } catch (error) {
    next(error);
  }
};

// Log out the current user
export const logout = (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);

    res.clearCookie('fitmap.sid', { path: '/' });
    res.status(204).end();
  });
};

// Retrieve the current authenticated user
export const me = (req, res) => {
  res.json({ user: req.user });
};
