
import { apiRequest } from './api'

export const equipmentService = {
  getTypes: () => apiRequest('/equipment-types'),

  getTypeById: (equipmentTypeId) =>
    apiRequest(`/equipment-types/${equipmentTypeId}`),

  getByGym: (gymId) =>
    apiRequest(`/gyms/${gymId}/equipment`),
}
