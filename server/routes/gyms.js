import express from 'express'
import { getGyms, getGymById, createGym, updateGym, deleteGym, getGymsForMap, getGymsNearby, filterEquipment } from '../controllers/gyms.js'
import { getInventoryByGym } from '../controllers/equipmentInventory.js'
import { getReviewsByGym } from '../controllers/reviews.js'
import { getPromotionsByGym } from '../controllers/promotions.js'

const router = express.Router()
router.get('/', getGyms)
router.get('/map', getGymsForMap)
router.get('/nearby', getGymsNearby)
router.get('/filter-equipment', filterEquipment)
router.get('/:id', getGymById)
router.post('/', createGym)
router.patch('/:id', updateGym)
router.delete('/:id', deleteGym)
router.get('/:id/equipment', getInventoryByGym)
router.get('/:id/reviews', getReviewsByGym)
router.get('/:id/promotions', getPromotionsByGym)

export default router
