import { apiRequest } from './api'

export const reviewService = {
  getAll: () =>
    apiRequest('/reviews'),

  getByGym: (gymId) =>
    apiRequest(`/gyms/${gymId}/reviews`),

  getByUserAndGym: (userId, gymId) =>
    apiRequest(`/reviews/${userId}/${gymId}`),

  create: (reviewData) =>
    apiRequest('/reviews', {
      method: 'POST',
      body: JSON.stringify(reviewData),
    }),

  update: (userId, gymId, reviewData) =>
    apiRequest(`/reviews/${userId}/${gymId}`, {
      method: 'PATCH',
      body: JSON.stringify(reviewData),
    }),
}