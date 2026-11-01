import express from 'express';
import {
  getVehicles,
  getCategories,
  getVehicleById,
  getVehicleAvailability,
  getAddOns
} from '../controllers/vehicleController.js';

const router = express.Router();

// Vehicle listings & categories
router.get('/categories', getCategories);
router.get('/', getVehicles);
router.get('/:id', getVehicleById);
router.get('/:id/availability', getVehicleAvailability);

export default router;

