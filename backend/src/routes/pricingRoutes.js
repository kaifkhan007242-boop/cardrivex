import express from 'express';
import { calculateSingleFare, estimateFleetFares } from '../controllers/pricingController.js';
import { getAddOns } from '../controllers/vehicleController.js';

const router = express.Router();

router.get('/add-ons', getAddOns);
router.post('/calculate', calculateSingleFare);
router.post('/estimate-fleet', estimateFleetFares);

export default router;

