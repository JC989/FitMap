import express from 'express'
import { getReviews, getReview, createReview, updateReview, deleteReview } from '../controllers/reviews.js'

const router = express.Router()
router.get('/', getReviews)
router.get('/:userId/:gymId', getReview)
router.post('/', createReview)
router.patch('/:userId/:gymId', updateReview)
router.delete('/:userId/:gymId', deleteReview)

export default router
