import express from 'express'
import {
  getInventory, getInventoryItem, createInventoryItem, updateInventoryItem, deleteInventoryItem
} from '../controllers/equipmentInventory.js'

const router = express.Router()
router.get('/', getInventory)
router.get('/:gymId/:equipmentTypeId', getInventoryItem)
router.post('/', createInventoryItem)
router.patch('/:gymId/:equipmentTypeId', updateInventoryItem)
router.delete('/:gymId/:equipmentTypeId', deleteInventoryItem)

export default router
