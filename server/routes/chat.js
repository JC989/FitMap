import express from 'express'
import { sendChatMessage } from '../controllers/chat.js'

const router = express.Router()
router.post('/', sendChatMessage)

export default router
