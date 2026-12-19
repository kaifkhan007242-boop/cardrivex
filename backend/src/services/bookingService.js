import supabase, { isSupabaseConfigured } from '../config/supabase.js';
import crypto from 'crypto';

/**
 * Generate a collision-resistant unique booking reference
 * Format: CDX-YYYY-XXXXX (e.g. CDX-2026-A7B29)
 */
export const generateBookingReference = () => {
  const year = new Date().getFullYear();
  const randomChars = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
  return `CDX-${year}-${randomChars}`;
};

/**
 * Resolve vehicle record by category from Supabase database
 */
export const resolveVehicleByCategory = async (category) => {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not configured. Bookings require a connected Supabase database.');
  }

  const { data, error } = await supabase
    .from('vehicles')
    .select('id, name, category, is_active')
    .eq('category', category.toLowerCase())
    .eq('is_active', true)
    .limit(1)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    console.error('[Supabase Resolve Vehicle Error]:', error.message);
    throw new Error(`Database error resolving vehicle: ${error.message}`);
  }

  return data;
};

/**
 * Insert booking into Supabase bookings table ONLY.
 * Persists all core fields plus round-trip, hourly, and passenger extension columns.
 * Never uses in-memory fallback; fails if Supabase is not configured.
 */
export const createBookingRecord = async (bookingData) => {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not configured. Bookings can only be saved to Supabase.');
  }

  let reference = generateBookingReference();
  let attempts = 0;
  const maxAttempts = 5;

  while (attempts < maxAttempts) {
    // 1. Full payload with all Phase 5 extension fields
    const fullPayload = {
      booking_reference: reference,
      customer_name: bookingData.customerName,
      customer_email: bookingData.customerEmail,
      customer_phone: bookingData.customerPhone,
      pickup_address: bookingData.pickupAddress,
      dropoff_address: bookingData.dropoffAddress,
      pickup_date: bookingData.pickupDate,
      pickup_time: bookingData.pickupTime,
      trip_type: bookingData.tripType,
      vehicle_id: bookingData.vehicleId,
      distance_km: 0.00,
      estimated_duration_min: bookingData.durationHours ? bookingData.durationHours * 60 : 0,
      base_fare: 0.00,
      add_ons_fare: 0.00,
      total_fare: 0.00,
      currency: 'INR',
      status: 'pending',
      payment_status: 'pending',
      payment_method: 'cash',
      flight_number: bookingData.flightNumber || null,
      special_requests: bookingData.specialRequests || null,
      return_date: bookingData.tripType === 'round_trip' ? (bookingData.returnDate || null) : null,
      return_time: bookingData.tripType === 'round_trip' ? (bookingData.returnTime || null) : null,
      duration_hours: bookingData.tripType === 'hourly' ? (Number(bookingData.durationHours) || 4) : 0,
      passenger_count: Number(bookingData.passengerCount) || 1,
      luggage_count: Number(bookingData.luggageCount) || 0,
      selected_add_ons: Array.isArray(bookingData.selectedAddOns) ? bookingData.selectedAddOns : [],
      fare_notice: 'Tariff to be confirmed upon reservation dispatch'
    };

    let { data, error } = await supabase
      .from('bookings')
      .insert([fullPayload])
      .select()
      .single();

    // If extension columns do not yet exist in the DB (pending migration execution in Supabase),
    // insert base schema columns to prevent service outage while logging clear migration notice
    if (error && (error.code === 'PGRST204' || (error.message && (error.message.includes('schema cache') || error.message.includes('does not exist'))))) {
      console.warn('[Supabase Migration Notice]: Extension columns not detected in schema cache. Inserting baseline columns. Run docs/migrations/20261103_phase5_booking_extensions.sql in Supabase SQL Editor.');
      
      const basePayload = {
        booking_reference: reference,
        customer_name: bookingData.customerName,
        customer_email: bookingData.customerEmail,
        customer_phone: bookingData.customerPhone,
        pickup_address: bookingData.pickupAddress,
        dropoff_address: bookingData.dropoffAddress,
        pickup_date: bookingData.pickupDate,
        pickup_time: bookingData.pickupTime,
        trip_type: bookingData.tripType,
        vehicle_id: bookingData.vehicleId,
        distance_km: 0.00,
        estimated_duration_min: bookingData.durationHours ? bookingData.durationHours * 60 : 0,
        base_fare: 0.00,
        add_ons_fare: 0.00,
        total_fare: 0.00,
        currency: 'INR',
        status: 'pending',
        payment_status: 'pending',
        payment_method: 'cash',
        flight_number: bookingData.flightNumber || null,
        special_requests: bookingData.specialRequests || null
      };

      const fallbackAttempt = await supabase
        .from('bookings')
        .insert([basePayload])
        .select()
        .single();

      data = fallbackAttempt.data;
      error = fallbackAttempt.error;
    }

    if (!error && data) {
      return {
        ...data,
        vehicleName: bookingData.vehicleName,
        category: bookingData.category,
        return_date: data.return_date || (bookingData.tripType === 'round_trip' ? bookingData.returnDate : null),
        return_time: data.return_time || (bookingData.tripType === 'round_trip' ? bookingData.returnTime : null),
        duration_hours: data.duration_hours !== undefined ? data.duration_hours : bookingData.durationHours,
        passenger_count: data.passenger_count || bookingData.passengerCount,
        luggage_count: data.luggage_count !== undefined ? data.luggage_count : bookingData.luggageCount,
        selected_add_ons: data.selected_add_ons || bookingData.selectedAddOns || [],
        fare_notice: data.fare_notice || 'Tariff to be confirmed upon reservation dispatch'
      };
    }

    // Check for collision on booking_reference (unique constraint code 23505)
    if (error && error.code === '23505' && error.message.includes('booking_reference')) {
      attempts++;
      reference = generateBookingReference();
      continue;
    }

    console.error('[Supabase Booking Insert Error]:', error ? error.message : 'Unknown database error');
    throw new Error(`Database booking error: ${error ? error.message : 'Unknown error'}`);
  }

  throw new Error('Unable to generate a unique booking reference. Please try again.');
};

/**
 * Retrieve safe customer-facing booking by reference from Supabase ONLY.
 * Strips customer_email, customer_phone, internal driver IDs and payment details.
 */
export const getBookingByReference = async (reference) => {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not configured.');
  }

  // 1. Try selecting with all extension fields
  let { data, error } = await supabase
    .from('bookings')
    .select(`
      id,
      booking_reference,
      customer_name,
      pickup_address,
      dropoff_address,
      pickup_date,
      pickup_time,
      trip_type,
      return_date,
      return_time,
      duration_hours,
      passenger_count,
      luggage_count,
      selected_add_ons,
      fare_notice,
      currency,
      status,
      flight_number,
      special_requests,
      created_at,
      vehicles:vehicle_id (name, category)
    `)
    .eq('booking_reference', reference)
    .single();

  // If extension columns not yet created in DB, fall back to baseline select
  if (error && (error.code === 'PGRST204' || (error.message && (error.message.includes('schema cache') || error.message.includes('does not exist'))))) {
    const baseSelect = await supabase
      .from('bookings')
      .select(`
        id,
        booking_reference,
        customer_name,
        pickup_address,
        dropoff_address,
        pickup_date,
        pickup_time,
        trip_type,
        currency,
        status,
        flight_number,
        special_requests,
        created_at,
        vehicles:vehicle_id (name, category)
      `)
      .eq('booking_reference', reference)
      .single();

    data = baseSelect.data;
    error = baseSelect.error;
  }

  if (error) {
    if (error.code === 'PGRST116') return null; // No match found
    throw error;
  }

  return {
    bookingReference: data.booking_reference,
    customerName: data.customer_name,
    pickupAddress: data.pickup_address,
    dropoffAddress: data.dropoff_address,
    pickupDate: data.pickup_date,
    pickupTime: data.pickup_time,
    tripType: data.trip_type,
    returnDate: data.return_date || null,
    returnTime: data.return_time || null,
    durationHours: data.duration_hours || null,
    passengerCount: data.passenger_count || 1,
    luggageCount: data.luggage_count || 0,
    selectedAddOns: data.selected_add_ons || [],
    fareNotice: data.fare_notice || 'Final fare will be confirmed upon reservation review.',
    currency: data.currency,
    status: data.status,
    flightNumber: data.flight_number,
    specialRequests: data.special_requests,
    createdAt: data.created_at,
    vehicle: data.vehicles || null
  };
};
