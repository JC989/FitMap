import express from 'express'
import { getMaintenanceRequests, getMaintenanceRequestById, createMaintenanceRequest, updateMaintenanceRequest, deleteMaintenanceRequest, resolveMaintenanceRequest } from '../controllers/maintenanceRequests.js'

const router = express.Router()
router.get('/', getMaintenanceRequests)
router.get('/:id', getMaintenanceRequestById)
router.post('/', createMaintenanceRequest)
router.patch('/:id', updateMaintenanceRequest)
router.patch('/:id/resolve', resolveMaintenanceRequest) // q13
router.delete('/:id', deleteMaintenanceRequest)

export default router
