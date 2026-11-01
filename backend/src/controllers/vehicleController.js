import { getVehiclesFromDb, getVehicleByIdFromDb } from '../services/vehicleService.js';
import { VALID_CATEGORIES, STANDARD_ADD_ONS } from '../config/fallbackData.js';

// GET /api/vehicles
export const getVehicles = async (req, res, next) => {
  try {
    const { category, active } = req.query;

    if (category && !VALID_CATEGORIES.includes(category.toLowerCase())) {
      return res.status(400).json({
        success: false,
        error: `Invalid vehicle category: '${category}'. Supported categories: ${VALID_CATEGORIES.join(', ')}`
      });
    }

    const activeOnly = active !== undefined ? active === 'true' : true;
    const vehicles = await getVehiclesFromDb({ category, activeOnly });

    return res.status(200).json({
      success: true,
      count: vehicles.length,
      data: vehicles
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/vehicles/categories
export const getCategories = async (req, res) => {
  return res.status(200).json({
    success: true,
    data: VALID_CATEGORIES
  });
};

// GET /api/vehicles/:id
export const getVehicleById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id || typeof id !== 'string') {
      return res.status(400).json({
        success: false,
        error: "Vehicle ID parameter is required"
      });
    }

    const vehicle = await getVehicleByIdFromDb(id);

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        error: `Vehicle with ID '${id}' was not found`
      });
    }

    return res.status(200).json({
      success: true,
      data: vehicle
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/vehicles/:id/availability
export const getVehicleAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    const vehicle = await getVehicleByIdFromDb(id);

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        error: `Vehicle with ID '${id}' was not found`
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        vehicleId: vehicle.id,
        name: vehicle.name,
        category: vehicle.category,
        isAvailable: vehicle.is_active,
        status: vehicle.is_active ? 'available' : 'maintenance'
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/pricing/add-ons
export const getAddOns = async (req, res) => {
  return res.status(200).json({
    success: true,
    count: STANDARD_ADD_ONS.length,
    data: STANDARD_ADD_ONS
  });
};

