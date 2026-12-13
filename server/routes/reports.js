
import express from 'express'
import {
  getCommissionReport,
  getPromotionRevenueReport,
  getPlanTierReport,
  getEquipmentDemandReport,
  exportGymsCsv
} from '../controllers/reports.js'

import {
  requireAuth,
  requireRole
} from '../middleware/auth.js'

const router = express.Router()

router.use(requireAuth)

router.get(
  '/commissions',
  requireRole('developer'),
  getCommissionReport
)

router.get(
  '/promotions',
  requireRole('developer'),
  getPromotionRevenueReport
)

router.get(
  '/plan-tiers',
  requireRole('developer'),
  getPlanTierReport
)

router.get(
  '/equipment-demand',
  requireRole('municipal_admin', 'developer'),
  getEquipmentDemandReport
)

router.get(
  '/gyms-export',
  requireRole('municipal_admin', 'developer'),
  exportGymsCsv
)

export default router
