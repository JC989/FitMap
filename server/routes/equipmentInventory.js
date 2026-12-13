import express from 'express'
import {
  getInventory, getInventoryItem, createInventoryItem, updateInventoryItem, deleteInventoryItem
} from '../controllers/equipmentInventory.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = express.Router()
router.get('/', getInventory)
router.get('/:gymId/:equipmentTypeId', getInventoryItem)
router.post('/', requireAuth, requireRole('municipal_admin'), createInventoryItem)
router.patch('/:gymId/:equipmentTypeId', requireAuth, requireRole('municipal_admin'), updateInventoryItem)
router.delete('/:gymId/:equipmentTypeId', requireAuth, requireRole('municipal_admin'), deleteInventoryItem)

export default router
