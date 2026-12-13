const API_URL = import.meta.env.VITE_API_URL
  || 'http://localhost:3000';

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}/api/auth${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    }
  });

  if (response.status === 204) return null;

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

export const authService = {
  login: (email, password) =>
    request('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  register: (username, email, password) =>
    request('/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password })
    }),

  me: () => request('/me'),

  logout: () => request('/logout', {
    method: 'POST'
  })
};