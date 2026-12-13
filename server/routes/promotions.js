import express from 'express'
import {
  getPromotions,
  getPromotionById,
  createPromotion,
  updatePromotion,
  deletePromotion
} from '../controllers/promotions.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = express.Router()

router.get('/', getPromotions)
router.get('/:id', getPromotionById)

router.post('/', requireAuth, requireRole('business'), createPromotion)
router.patch('/:id', requireAuth, requireRole('business'), updatePromotion)
router.delete('/:id', requireAuth, requireRole('business'), deletePromotion)

export default router