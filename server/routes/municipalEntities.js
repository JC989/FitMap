import express from 'express'
import { getMunicipalEntities, getMunicipalEntityById, createMunicipalEntity, updateMunicipalEntity, deleteMunicipalEntity } from '../controllers/municipalEntities.js'

const router = express.Router()
router.get('/', getMunicipalEntities)
router.get('/:id', getMunicipalEntityById)
router.post('/', createMunicipalEntity)
router.patch('/:id', updateMunicipalEntity)
router.delete('/:id', deleteMunicipalEntity)

export default router
