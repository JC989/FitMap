import express from 'express'
import { getTrainerBookings, getTrainerBookingById, createTrainerBooking, updateTrainerBooking, deleteTrainerBooking } from '../controllers/trainerBookings.js'

const router = express.Router()
router.get('/', getTrainerBookings)
router.get('/:id', getTrainerBookingById)
router.post('/', createTrainerBooking)
router.patch('/:id', updateTrainerBooking)
router.delete('/:id', deleteTrainerBooking)

export default router
