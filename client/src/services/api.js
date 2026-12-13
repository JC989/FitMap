
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || '/api'
).replace(/\/$/, '')

export async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    const data = await response.json().catch(() => ({}))

    const error = new Error(
      data.error ||
      data.message ||
      `Request failed: ${response.status}`
    )

    error.status = response.status

    throw error
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}
