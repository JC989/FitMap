import express from 'express'
import { getGyms, getGymById, createGym, updateGym, deleteGym, getGymsForMap, getGymsNearby, filterEquipment } from '../controllers/gyms.js'
import { getInventoryByGym } from '../controllers/equipmentInventory.js'
import { getReviewsByGym } from '../controllers/reviews.js'
import { getPromotionsByGym } from '../controllers/promotions.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = express.Router()
router.get('/', getGyms)
router.get('/map', getGymsForMap)
router.get('/nearby', getGymsNearby)
router.get('/filter-equipment', filterEquipment)
router.get('/:id', getGymById)
router.post('/', requireAuth, requireRole('municipal_admin'), createGym)
router.patch('/:id', requireAuth, requireRole('municipal_admin'), updateGym)
router.delete('/:id', requireAuth, requireRole('municipal_admin'), deleteGym)
router.get('/:id/equipment', getInventoryByGym)
router.get('/:id/reviews', getReviewsByGym)
router.get('/:id/promotions', getPromotionsByGym)

export default router
