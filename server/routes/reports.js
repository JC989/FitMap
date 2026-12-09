import express from 'express'
import {
  getCommissionReport, getPromotionRevenueReport, getPlanTierReport,
  getEquipmentDemandReport, exportGymsCsv
} from '../controllers/reports.js'

const router = express.Router()
router.get('/commissions', getCommissionReport)          
router.get('/promotions', getPromotionRevenueReport)     
router.get('/plan-tiers', getPlanTierReport)          
router.get('/equipment-demand', getEquipmentDemandReport) 
router.get('/gyms-export', exportGymsCsv)            

export default router
