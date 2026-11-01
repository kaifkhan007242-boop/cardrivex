import { STANDARD_ADD_ONS } from '../config/fallbackData.js';

/**
 * Calculate fare based strictly on vehicle rates, trip type, distance/duration, and add-ons.
 *
 * Rates from vehicle:
 * - base_fare: Base booking/dispatch fee
 * - per_km_rate: Rate per kilometer
 * - per_minute_rate: Rate per minute (used for duration or converted to hourly rate)
 *
 * Trip Types:
 * - 'one_way': base_fare + (distance_km * per_km_rate) + (estimated_duration_min * per_minute_rate)
 * - 'round_trip': (distance_km * per_km_rate * 2) + base_fare * 1.5 + (estimated_duration_min * per_minute_rate * 2)
 * - 'hourly': hourly_rate * hours (where hourly_rate = per_minute_rate * 60 + base_fare / 2, minimum 2 hours)
 */

export const calculateFare = ({
  vehicle,
  tripType = 'one_way',
  distanceKm = 0,
  durationMinutes = 0,
  hours = 1,
  selectedAddOns = []
}) => {
  const baseFare = Number(vehicle.base_fare) || 0;
  const perKmRate = Number(vehicle.per_km_rate) || 0;
  const perMinuteRate = Number(vehicle.per_minute_rate) || 0;

  let journeyFare = 0;
  const breakdown = {
    baseFare: 0,
    distanceFare: 0,
    durationFare: 0,
    hourlyFare: 0,
    addOnsTotal: 0,
    subtotal: 0,
    total: 0
  };

  if (tripType === 'hourly') {
    const hourlyDuration = Math.max(1, Number(hours) || 1);
    // Base hourly calculation: rate per minute * 60 plus fractional base fare
    const hourlyRate = (perMinuteRate * 60) + (baseFare * 0.4);
    journeyFare = Number((hourlyRate * hourlyDuration).toFixed(2));
    breakdown.hourlyFare = journeyFare;
    breakdown.baseFare = Number((baseFare * 0.4 * hourlyDuration).toFixed(2));
  } else if (tripType === 'round_trip') {
    const roundDistance = Number(distanceKm) * 2;
    const roundDuration = Number(durationMinutes) * 2;
    const distanceFare = Number((roundDistance * perKmRate).toFixed(2));
    const durationFare = Number((roundDuration * perMinuteRate).toFixed(2));
    const roundBaseFare = Number((baseFare * 1.5).toFixed(2));

    journeyFare = Number((roundBaseFare + distanceFare + durationFare).toFixed(2));
    breakdown.baseFare = roundBaseFare;
    breakdown.distanceFare = distanceFare;
    breakdown.durationFare = durationFare;
  } else {
    // Default: 'one_way'
    const distanceFare = Number((Number(distanceKm) * perKmRate).toFixed(2));
    const durationFare = Number((Number(durationMinutes) * perMinuteRate).toFixed(2));

    journeyFare = Number((baseFare + distanceFare + durationFare).toFixed(2));
    breakdown.baseFare = baseFare;
    breakdown.distanceFare = distanceFare;
    breakdown.durationFare = durationFare;
  }

  // Calculate Add-ons
  let addOnsTotal = 0;
  const addOnsDetailed = [];

  if (Array.isArray(selectedAddOns) && selectedAddOns.length > 0) {
    selectedAddOns.forEach(addonId => {
      const match = STANDARD_ADD_ONS.find(a => a.id === addonId);
      if (match) {
        addOnsTotal += match.price;
        addOnsDetailed.push({
          id: match.id,
          name: match.name,
          price: match.price
        });
      }
    });
  }

  breakdown.addOnsTotal = Number(addOnsTotal.toFixed(2));
  breakdown.subtotal = journeyFare;
  breakdown.total = Number((journeyFare + addOnsTotal).toFixed(2));

  return {
    currency: 'USD',
    vehicleId: vehicle.id,
    vehicleName: vehicle.name,
    category: vehicle.category,
    tripType,
    distanceKm: Number(distanceKm) || 0,
    durationMinutes: Number(durationMinutes) || 0,
    hours: tripType === 'hourly' ? Number(hours) : null,
    breakdown,
    addOns: addOnsDetailed
  };
};

