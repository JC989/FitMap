import express from 'express'
import {
  getMaintenanceRequests,
  getMaintenanceRequestById,
  createMaintenanceRequest,
  updateMaintenanceRequest,
  resolveMaintenanceRequest,
  deleteMaintenanceRequest,
  scheduleMaintenanceRequest
} from '../controllers/maintenanceRequests.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = express.Router()
router.get('/', requireAuth, getMaintenanceRequests)
router.get('/:id', requireAuth, getMaintenanceRequestById)
router.post('/', requireAuth, createMaintenanceRequest)
router.patch('/:id', requireAuth, requireRole('municipal_admin'), updateMaintenanceRequest)
router.patch('/:id/schedule', requireAuth, requireRole('municipal_admin'), scheduleMaintenanceRequest)
router.patch('/:id/resolve', requireAuth, requireRole('municipal_admin'), resolveMaintenanceRequest) // q13
router.delete('/:id', requireAuth, requireRole('municipal_admin'), deleteMaintenanceRequest)

export default router
