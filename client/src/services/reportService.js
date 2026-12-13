import { apiRequest } from './api';

export const reportService = {
  // Monthly trainer booking commissions
  getCommissions: () =>
    apiRequest('/reports/commissions'),

  // Business promotional fees
  getPromotions: () =>
    apiRequest('/reports/promotions'),

  // Municipal membership tier distribution
  getPlanTiers: () =>
    apiRequest('/reports/plan-tiers'),
};
