
import { apiRequest } from './api';

export const municipalService = {
  // Retrieve all municipal organizations
  getAll: () => apiRequest('/municipal-entities'),

  // Retrieve a specific municipal organization
  getById: (id) =>
    apiRequest(`/municipal-entities/${id}`),

  // Retrieve the municipality's active repair queue
  getRepairQueue: (id) =>
    apiRequest(`/municipal-entities/${id}/repair-queue`),

  // Retrieve equipment inventory
  getInventory: () =>
    apiRequest('/inventory'),

  // Retrieve equipment type names and details
  getEquipmentTypes: () =>
    apiRequest('/equipment-types'),

  // Retrieve maintenance requests
  getMaintenanceRequests: () =>
    apiRequest('/maintenance-requests'),

  // Retrieve equipment availability analytics
  getEquipmentDemand: () =>
    apiRequest('/reports/equipment-demand'),
};
