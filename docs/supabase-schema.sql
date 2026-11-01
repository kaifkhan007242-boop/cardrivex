-- ==============================================================================
-- LUXURY CAR & TAXI BOOKING PLATFORM - SUPABASE POSTGRESQL INITIAL SCHEMA
-- Phase 1: Vehicles, Drivers, Bookings tables with constraints and indexes
-- Note: GPS tracking and live driver tracking are excluded per requirements.
-- Status transitions are managed via backend API / Admin dispatch updates.
-- ==============================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. VEHICLES TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('sedan', 'executive', 'luxury', 'suv', 'van')),
    passenger_capacity SMALLINT NOT NULL CHECK (passenger_capacity > 0 AND passenger_capacity <= 30),
    luggage_capacity SMALLINT NOT NULL CHECK (luggage_capacity >= 0 AND luggage_capacity <= 30),
    base_fare NUMERIC(10, 2) NOT NULL CHECK (base_fare >= 0),
    per_km_rate NUMERIC(10, 2) NOT NULL CHECK (per_km_rate >= 0),
    per_minute_rate NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (per_minute_rate >= 0),
    image_url TEXT,
    features JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes for vehicles table
CREATE INDEX IF NOT EXISTS idx_vehicles_category ON vehicles (category);
CREATE INDEX IF NOT EXISTS idx_vehicles_active ON vehicles (is_active);

-- ------------------------------------------------------------------------------
-- 2. DRIVERS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS drivers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) UNIQUE,
    phone VARCHAR(50) NOT NULL,
    license_number VARCHAR(100) UNIQUE,
    assigned_vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'assigned', 'on_trip', 'off_duty')),
    rating NUMERIC(3, 2) NOT NULL DEFAULT 5.00 CHECK (rating >= 1.00 AND rating <= 5.00),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes for drivers table
CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers (status);
CREATE INDEX IF NOT EXISTS idx_drivers_assigned_vehicle ON drivers (assigned_vehicle_id);

-- ------------------------------------------------------------------------------
-- 3. BOOKINGS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_reference VARCHAR(30) NOT NULL UNIQUE,
    customer_name VARCHAR(150) NOT NULL,
    customer_email VARCHAR(150) NOT NULL,
    customer_phone VARCHAR(50) NOT NULL,
    pickup_address TEXT NOT NULL,
    dropoff_address TEXT NOT NULL,
    pickup_date DATE NOT NULL,
    pickup_time TIME NOT NULL,
    trip_type VARCHAR(30) NOT NULL DEFAULT 'one_way' CHECK (trip_type IN ('one_way', 'round_trip', 'hourly')),
    vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
    assigned_driver_id UUID REFERENCES drivers(id) ON DELETE SET NULL,
    distance_km NUMERIC(8, 2) NOT NULL DEFAULT 0.00 CHECK (distance_km >= 0),
    estimated_duration_min INTEGER NOT NULL DEFAULT 0 CHECK (estimated_duration_min >= 0),
    base_fare NUMERIC(10, 2) NOT NULL CHECK (base_fare >= 0),
    add_ons_fare NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (add_ons_fare >= 0),
    total_fare NUMERIC(10, 2) NOT NULL CHECK (total_fare >= 0),
    currency VARCHAR(10) NOT NULL DEFAULT 'USD',
    -- Status progression managed manually by dispatch / admin:
    status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'driver_assigned', 'completed', 'cancelled')),
    payment_status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'cash_on_trip')),
    payment_method VARCHAR(50) NOT NULL DEFAULT 'cash',
    flight_number VARCHAR(50),
    special_requests TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes for bookings query performance
CREATE INDEX IF NOT EXISTS idx_bookings_reference ON bookings (booking_reference);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (status);
CREATE INDEX IF NOT EXISTS idx_bookings_vehicle_id ON bookings (vehicle_id);
CREATE INDEX IF NOT EXISTS idx_bookings_driver_id ON bookings (assigned_driver_id);
CREATE INDEX IF NOT EXISTS idx_bookings_pickup_date ON bookings (pickup_date);
CREATE INDEX IF NOT EXISTS idx_bookings_customer_email ON bookings (customer_email);

-- ------------------------------------------------------------------------------
-- 4. AUTOMATIC UPDATED_AT TRIGGER
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_vehicles_updated_at ON vehicles;
CREATE TRIGGER trg_vehicles_updated_at
BEFORE UPDATE ON vehicles
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_drivers_updated_at ON drivers;
CREATE TRIGGER trg_drivers_updated_at
BEFORE UPDATE ON drivers
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_bookings_updated_at ON bookings;
CREATE TRIGGER trg_bookings_updated_at
BEFORE UPDATE ON bookings
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

-- ------------------------------------------------------------------------------
-- 5. INITIAL SEED DATA FOR FLEET VEHICLES
-- ------------------------------------------------------------------------------
INSERT INTO vehicles (name, category, passenger_capacity, luggage_capacity, base_fare, per_km_rate, per_minute_rate, image_url, features, is_active)
VALUES
    ('Executive Sedan - Mercedes E-Class', 'executive', 3, 2, 35.00, 2.50, 0.40, '/fleet/executive-sedan.png', '["Free High-Speed Wi-Fi", "Bottled Artesian Water", "Leather Upholstery", "Climate Control", "Phone Charger"]'::jsonb, true),
    ('First Class Luxury - Mercedes S-Class', 'luxury', 3, 3, 65.00, 3.80, 0.65, '/fleet/first-class.png', '["Ultra-Quiet Cabin", "Heated & Massaging Seats", "Premium Sound System", "Chilled Refreshments", "Dedicated Chauffeur"]'::jsonb, true),
    ('Luxury SUV - Cadillac Escalade', 'suv', 6, 6, 50.00, 3.20, 0.50, '/fleet/luxury-suv.png', '["Spacious Luggage Trunk", "Panoramic Sunroof", "Rear Seat Entertainment", "All-Wheel Drive", "Complimentary Water"]'::jsonb, true),
    ('Executive Van - Mercedes Sprinter', 'van', 12, 12, 85.00, 4.20, 0.70, '/fleet/executive-van.png', '["Group Seating", "High Ceiling Walk-in", "Executive Work Tables", "Power Outlets Every Row", "Privacy Tinted Glass"]'::jsonb, true),
    ('Standard Comfort - Toyota Camry Hybrid', 'sedan', 4, 3, 20.00, 1.80, 0.25, '/fleet/standard-sedan.png', '["Eco-Friendly Hybrid", "Spacious Interior", "Air Conditioned", "USB Charging", "Smooth Ride"]'::jsonb, true)
ON CONFLICT DO NOTHING;
