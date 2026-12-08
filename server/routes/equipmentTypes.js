import express from 'express'
import { getEquipmentTypes, getEquipmentTypeById, createEquipmentType, updateEquipmentType, deleteEquipmentType } from '../controllers/equipmentTypes.js'

const router = express.Router()
router.get('/', getEquipmentTypes)
router.get('/:id', getEquipmentTypeById)
router.post('/', createEquipmentType)
router.patch('/:id', updateEquipmentType)
router.delete('/:id', deleteEquipmentType)

export default router
