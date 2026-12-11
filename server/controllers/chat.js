import { generateChatReply } from '../services/chat.js'

// POST /api/chat: body is { message, history?, location? }
export const sendChatMessage = async (req, res) => {
  const { message, history = [], location } = req.body

  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'message is required' })
  }
  if (!Array.isArray(history)) {
    return res.status(400).json({ error: 'history must be an array' })
  }

  try {
    const result = await generateChatReply(message, history, location)
    res.status(200).json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}
