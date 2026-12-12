
import { apiRequest } from './api'

export const chatService = {
  sendMessage: (message, history = [], location = null) =>
    apiRequest('/chat', {
      method: 'POST',
      body: JSON.stringify({
        message,
        history,
        ...(location ? { location } : {}),
      }),
    }),
}
