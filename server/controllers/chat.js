
import { generateChatReply } from '../services/chat.js'
import { isValidBody } from '../utils/validation.js'
import { MAX_HISTORY_ENTRIES, MAX_HISTORY_BYTES } from '../utils/chatHistory.js'

const MAX_MESSAGE_LENGTH = 2000

const isValidLocation = (location) => {
  if (!isValidBody(location)) return false

  return (
    Number.isFinite(location.lat) &&
    Number.isFinite(location.lng) &&
    location.lat >= -90 &&
    location.lat <= 90 &&
    location.lng >= -180 &&
    location.lng <= 180
  )
}

const isValidHistory = (history) => {
  if (!Array.isArray(history)) return false

  if (history.length > MAX_HISTORY_ENTRIES) {
    return false
  }

  if (Buffer.byteLength(JSON.stringify(history), 'utf8') >
      MAX_HISTORY_BYTES) {
    return false
  }

  return history.every(entry =>
    isValidBody(entry) &&
    ['user', 'model'].includes(entry.role) &&
    Array.isArray(entry.parts) &&
    entry.parts.length > 0 &&
    entry.parts.every(part =>
      isValidBody(part)
    )
  )
}

// Factory allows tests to mock the AI service
export const createChatHandler = (generateReply) => {
  return async (req, res) => {
    try {
      if (!isValidBody(req.body)) {
        return res.status(400).json({
          error: 'Invalid request body'
        })
      }

      const {
        message,
        history = [],
        location
      } = req.body

      if (typeof message !== 'string' ||
          !message.trim() ||
          message.length > MAX_MESSAGE_LENGTH) {
        return res.status(400).json({
          error: 'Message must contain 1 to 2000 characters'
        })
      }

      if (!isValidHistory(history)) {
        return res.status(400).json({
          error: 'Invalid or excessive conversation history'
        })
      }

      if (location !== undefined &&
          location !== null &&
          !isValidLocation(location)) {
        return res.status(400).json({
          error: 'Invalid location coordinates'
        })
      }

      const safeLocation = location
        ? {
            lat: location.lat,
            lng: location.lng
          }
        : undefined

      const result = await generateReply(
        message.trim(),
        history,
        safeLocation
      )

      res.status(200).json(result)
    } catch (error) {
      console.error('Chat generation failed:', error.name)

      return res.status(500).json({
        error: 'Unable to generate a chat response'
      })
    }
  }
}

export const sendChatMessage = createChatHandler(
  generateChatReply
)
