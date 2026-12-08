import express from 'express'
import { getMaintenanceRequests, getMaintenanceRequestById, createMaintenanceRequest, updateMaintenanceRequest, deleteMaintenanceRequest } from '../controllers/maintenanceRequests.js'

const router = express.Router()
router.get('/', getMaintenanceRequests)
router.get('/:id', getMaintenanceRequestById)
router.post('/', createMaintenanceRequest)
router.patch('/:id', updateMaintenanceRequest)
router.delete('/:id', deleteMaintenanceRequest)

export default router
