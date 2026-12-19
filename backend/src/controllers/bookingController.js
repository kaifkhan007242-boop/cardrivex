import {
  resolveVehicleByCategory,
  createBookingRecord,
  getBookingByReference
} from '../services/bookingService.js';

// ─── Validation helpers ───────────────────────────────────────────────────────

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s\-().]{7,20}$/;
const REFERENCE_REGEX = /^CDX-\d{4}-[A-F0-9]{5}$/;
const VALID_TRIP_TYPES = ['one_way', 'round_trip', 'hourly'];
const VALID_CATEGORIES = ['sedan', 'executive', 'luxury', 'suv', 'van'];

/**
 * Return today's date string (YYYY-MM-DD) in local time
 */
const todayString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// ─── POST /api/bookings ───────────────────────────────────────────────────────

/**
 * createBooking
 * Validates the request body, resolves the vehicle, then persists the booking.
 */
export const createBooking = async (req, res, next) => {
  try {
    const {
      customerName,
      customerEmail,
      customerPhone,
      pickupAddress,
      dropoffAddress,
      pickupDate,
      pickupTime,
      tripType,
      category,
      returnDate,
      returnTime,
      hours,
      passengers,
      luggage,
      flightNumber,
      specialRequests,
      selectedAddOns
    } = req.body;

    // ── Required field validation ──────────────────────────────────────────
    const errors = [];

    if (!customerName || typeof customerName !== 'string' || customerName.trim().length < 2) {
      errors.push('customerName: Full name is required (minimum 2 characters).');
    }

    if (!customerEmail || !EMAIL_REGEX.test(customerEmail.trim())) {
      errors.push('customerEmail: A valid email address is required.');
    }

    if (!customerPhone || !PHONE_REGEX.test(customerPhone.trim())) {
      errors.push('customerPhone: A valid phone number is required (7–20 digits).');
    }

    if (!pickupAddress || typeof pickupAddress !== 'string' || pickupAddress.trim().length < 3) {
      errors.push('pickupAddress: Pickup address is required.');
    }

    if (!tripType || !VALID_TRIP_TYPES.includes(tripType)) {
      errors.push(`tripType: Must be one of: ${VALID_TRIP_TYPES.join(', ')}.`);
    }

    // Drop-off is required except for hourly trips
    if (tripType !== 'hourly') {
      if (!dropoffAddress || typeof dropoffAddress !== 'string' || dropoffAddress.trim().length < 3) {
        errors.push('dropoffAddress: Drop-off address is required for this trip type.');
      }
    }

    if (!pickupDate || typeof pickupDate !== 'string') {
      errors.push('pickupDate: Pickup date is required.');
    } else if (pickupDate < todayString()) {
      errors.push('pickupDate: Pickup date cannot be in the past.');
    }

    if (!pickupTime || typeof pickupTime !== 'string' || !/^\d{2}:\d{2}$/.test(pickupTime)) {
      errors.push('pickupTime: Pickup time is required (HH:MM format).');
    }

    if (!category || !VALID_CATEGORIES.includes(category.toLowerCase())) {
      errors.push(`category: Must be one of: ${VALID_CATEGORIES.join(', ')}.`);
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed. Please correct the highlighted fields.',
        errors
      });
    }

    // ── Resolve vehicle ────────────────────────────────────────────────────
    const vehicle = await resolveVehicleByCategory(category.toLowerCase());

    if (!vehicle) {
      return res.status(422).json({
        success: false,
        message: `No active vehicle found for category: ${category}. Please choose a different vehicle class.`
      });
    }

    // ── Assemble service payload ───────────────────────────────────────────
    const bookingPayload = {
      customerName:    customerName.trim(),
      customerEmail:   customerEmail.trim().toLowerCase(),
      customerPhone:   customerPhone.trim(),
      pickupAddress:   pickupAddress.trim(),
      dropoffAddress:  tripType === 'hourly'
        ? (dropoffAddress && dropoffAddress.trim().length >= 3 ? dropoffAddress.trim() : 'As Directed')
        : (dropoffAddress || '').trim(),
      pickupDate,
      pickupTime,
      tripType,
      category:        category.toLowerCase(),
      vehicleId:       vehicle.id,
      vehicleName:     vehicle.name,
      returnDate:      tripType === 'round_trip' ? (returnDate || null) : null,
      returnTime:      tripType === 'round_trip' ? (returnTime || null) : null,
      durationHours:   tripType === 'hourly' ? (Number(hours) || 4) : null,
      passengerCount:  Number(passengers) || 1,
      luggageCount:    Number(luggage) || 0,
      flightNumber:    flightNumber ? flightNumber.trim() : null,
      specialRequests: specialRequests ? specialRequests.trim() : null,
      selectedAddOns:  Array.isArray(selectedAddOns) ? selectedAddOns : []
    };

    // ── Persist booking ────────────────────────────────────────────────────
    const booking = await createBookingRecord(bookingPayload);

    return res.status(201).json({
      success: true,
      message: 'Booking reservation submitted successfully. Pending confirmation.',
      data: {
        bookingReference: booking.booking_reference,
        customerName:     booking.customer_name,
        pickupAddress:    booking.pickup_address,
        dropoffAddress:   booking.dropoff_address,
        pickupDate:       booking.pickup_date,
        pickupTime:       booking.pickup_time,
        tripType:         booking.trip_type,
        returnDate:       booking.return_date || (bookingPayload.returnDate || null),
        returnTime:       booking.return_time || (bookingPayload.returnTime || null),
        durationHours:    booking.duration_hours !== undefined ? booking.duration_hours : (bookingPayload.durationHours || null),
        passengerCount:   booking.passenger_count !== undefined ? booking.passenger_count : bookingPayload.passengerCount,
        luggageCount:     booking.luggage_count !== undefined ? booking.luggage_count : bookingPayload.luggageCount,
        category:         bookingPayload.category,
        vehicleName:      bookingPayload.vehicleName,
        selectedAddOns:   booking.selected_add_ons || bookingPayload.selectedAddOns,
        currency:         'INR',
        status:           booking.status || 'pending',
        fareNotice:       booking.fare_notice || 'Final fare will be confirmed upon reservation review.',
        createdAt:        booking.created_at
      }
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/bookings/:reference ────────────────────────────────────────────

/**
 * getBookingByRef
 * Returns safe customer-facing booking details for a given reference.
 */
export const getBookingByRef = async (req, res, next) => {
  try {
    const { reference } = req.params;

    if (!reference || !REFERENCE_REGEX.test(reference.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking reference format. Expected: CDX-YYYY-XXXXX'
      });
    }

    const booking = await getBookingByReference(reference.toUpperCase());

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: `No booking found for reference: ${reference.toUpperCase()}`
      });
    }

    return res.status(200).json({
      success: true,
      data: booking
    });
  } catch (err) {
    next(err);
  }
};

