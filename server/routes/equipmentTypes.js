import express from 'express'
import { getEquipmentTypes, getEquipmentTypeById, createEquipmentType, updateEquipmentType, deleteEquipmentType } from '../controllers/equipmentTypes.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = express.Router()
router.get('/', getEquipmentTypes)
router.get('/:id', getEquipmentTypeById)
router.post('/', requireAuth, requireRole('developer'), createEquipmentType)
router.patch('/:id', requireAuth, requireRole('developer'), updateEquipmentType)
router.delete('/:id', requireAuth, requireRole('developer'), deleteEquipmentType)

export default router
