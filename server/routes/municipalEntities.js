import express from 'express'
import {
  getMunicipalEntities,
  getMunicipalEntityById,
  createMunicipalEntity,
  updateMunicipalEntity,
  deleteMunicipalEntity
} from '../controllers/municipalEntities.js'
import { getRepairQueue } from '../controllers/maintenanceRequests.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = express.Router()

router.get('/', getMunicipalEntities)
router.get('/:id', getMunicipalEntityById)

router.post('/', requireAuth, requireRole('developer'), createMunicipalEntity)
router.patch('/:id', requireAuth, requireRole('developer'), updateMunicipalEntity)
router.delete('/:id', requireAuth, requireRole('developer'), deleteMunicipalEntity)

router.get('/:id/repair-queue', requireAuth, requireRole('municipal_admin', 'developer'), getRepairQueue)

export default router