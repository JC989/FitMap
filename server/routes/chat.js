
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { sendChatMessage } from '../controllers/chat.js'

const router = express.Router()

const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: 'Too many chat requests. Please try again later.'
  }
})

router.post('/', chatLimiter, sendChatMessage)

export default router
