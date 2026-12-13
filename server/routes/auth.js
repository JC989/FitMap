import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';

import {
  register,
  login,
  logout,
  me
} from '../controllers/auth.js';

import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Prevent excessive login and registration attempts
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false
});

// Authentication endpoints
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, me);

export default router;