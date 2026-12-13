
import { apiRequest } from './api'

export const authService = {
  login: (email, password) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (username, email, password) =>
    apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username,
        email,
        password,
      }),
    }),

  me: () => apiRequest('/auth/me'),

  logout: () =>
    apiRequest('/auth/logout', {
      method: 'POST',
    }),
}
