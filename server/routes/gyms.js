import express from 'express'
import { getGyms, getGymById, createGym, updateGym, deleteGym } from '../controllers/gyms.js'
import { getInventoryByGym } from '../controllers/equipmentInventory.js'
import { getReviewsByGym } from '../controllers/reviews.js'

const router = express.Router()
router.get('/', getGyms)
router.get('/:id', getGymById)
router.post('/', createGym)
router.patch('/:id', updateGym)
router.delete('/:id', deleteGym)

// One gym's related data, for the gym detail page
router.get('/:id/equipment', getInventoryByGym)
router.get('/:id/reviews', getReviewsByGym)

export default router
