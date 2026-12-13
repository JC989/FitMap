
import express from 'express'
import {
  getReviews,
  getReview,
  createReview,
  updateReview,
  deleteReview
} from '../controllers/reviews.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

router.get('/', getReviews)
router.get('/:userId/:gymId', getReview)

router.post('/', requireAuth, createReview)
router.patch('/:userId/:gymId', requireAuth, updateReview)
router.delete('/:userId/:gymId', requireAuth, deleteReview)

export default router
