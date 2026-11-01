import { getVehicleByIdFromDb, getVehiclesFromDb } from '../services/vehicleService.js';
import { calculateFare } from '../services/pricingService.js';

// POST /api/pricing/calculate
export const calculateSingleFare = async (req, res, next) => {
  try {
    const { vehicleId, tripType = 'one_way', distanceKm = 0, durationMinutes = 0, hours = 1, addOns = [] } = req.body;

    if (!vehicleId) {
      return res.status(400).json({
        success: false,
        error: "Missing required parameter: 'vehicleId'"
      });
    }

    const validTripTypes = ['one_way', 'round_trip', 'hourly'];
    if (!validTripTypes.includes(tripType)) {
      return res.status(400).json({
        success: false,
        error: `Invalid tripType: '${tripType}'. Supported: ${validTripTypes.join(', ')}`
      });
    }

    if (tripType !== 'hourly' && (isNaN(Number(distanceKm)) || Number(distanceKm) < 0)) {
      return res.status(400).json({
        success: false,
        error: "'distanceKm' must be a non-negative number"
      });
    }

    if (tripType === 'hourly' && (isNaN(Number(hours)) || Number(hours) <= 0)) {
      return res.status(400).json({
        success: false,
        error: "'hours' must be a positive number for hourly bookings"
      });
    }

    const vehicle = await getVehicleByIdFromDb(vehicleId);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        error: `Vehicle with ID '${vehicleId}' not found`
      });
    }

    const calculation = calculateFare({
      vehicle,
      tripType,
      distanceKm: Number(distanceKm) || 0,
      durationMinutes: Number(durationMinutes) || 0,
      hours: Number(hours) || 1,
      selectedAddOns: addOns
    });

    return res.status(200).json({
      success: true,
      data: calculation
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/pricing/estimate-fleet
// Calculates fare estimates across all active vehicles simultaneously for a given route/duration
export const estimateFleetFares = async (req, res, next) => {
  try {
    const { tripType = 'one_way', distanceKm = 0, durationMinutes = 0, hours = 1, addOns = [] } = req.body;

    const validTripTypes = ['one_way', 'round_trip', 'hourly'];
    if (!validTripTypes.includes(tripType)) {
      return res.status(400).json({
        success: false,
        error: `Invalid tripType: '${tripType}'. Supported: ${validTripTypes.join(', ')}`
      });
    }

    const vehicles = await getVehiclesFromDb({ activeOnly: true });

    const estimates = vehicles.map(vehicle => {
      return calculateFare({
        vehicle,
        tripType,
        distanceKm: Number(distanceKm) || 0,
        durationMinutes: Number(durationMinutes) || 0,
        hours: Number(hours) || 1,
        selectedAddOns: addOns
      });
    });

    return res.status(200).json({
      success: true,
      count: estimates.length,
      data: estimates
    });
  } catch (error) {
    next(error);
  }
};

