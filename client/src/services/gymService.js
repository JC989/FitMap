
import { apiRequest } from './api'

export const gymService = {
  getAll: () => apiRequest('/gyms'),

  getMapGyms: () => apiRequest('/gyms/map'),

  getById: (gymId) =>
    apiRequest(`/gyms/${gymId}`),

  getEquipment: (gymId) =>
    apiRequest(`/gyms/${gymId}/equipment`),

  getReviews: (gymId) =>
    apiRequest(`/gyms/${gymId}/reviews`),

  getNearby: (lat, lng, radius = 5) => {
    const params = new URLSearchParams({
      lat,
      lng,
      radius,
    })

    return apiRequest(`/gyms/nearby?${params}`)
  },

  filterEquipment: (equipment, accessible = false) => {
    const params = new URLSearchParams({
      equipment,
      accessible,
    })

    return apiRequest(`/gyms/filter-equipment?${params}`)
  },

  create: (gymData) =>
    apiRequest('/gyms', {
      method: 'POST',
      body: JSON.stringify(gymData),
    }),
}
