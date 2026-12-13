
import express from 'express'
import {
  getTrainerBookings,
  getTrainerBookingById,
  createTrainerBooking,
  updateTrainerBooking,
  deleteTrainerBooking
} from '../controllers/trainerBookings.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

router.get('/', requireAuth, getTrainerBookings)
router.get('/:id', requireAuth, getTrainerBookingById)

router.post('/', requireAuth, createTrainerBooking)
router.patch('/:id', requireAuth, updateTrainerBooking)
router.delete('/:id', requireAuth, deleteTrainerBooking)

export default router
