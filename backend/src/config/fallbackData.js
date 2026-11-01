// Fallback initial dataset matching docs/supabase-schema.sql exactly
// Used for testing and when remote Supabase credentials are in development/mock mode.

export const FALLBACK_VEHICLES = [
  {
    id: "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c01",
    name: "Executive Sedan - Mercedes E-Class",
    category: "executive",
    passenger_capacity: 3,
    luggage_capacity: 2,
    base_fare: 35.00,
    per_km_rate: 2.50,
    per_minute_rate: 0.40,
    image_url: "/fleet/executive-sedan.png",
    features: [
      "Free High-Speed Wi-Fi",
      "Bottled Artesian Water",
      "Leather Upholstery",
      "Climate Control",
      "Phone Charger"
    ],
    is_active: true,
    created_at: "2026-11-01T00:00:00.000Z",
    updated_at: "2026-11-01T00:00:00.000Z"
  },
  {
    id: "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c02",
    name: "First Class Luxury - Mercedes S-Class",
    category: "luxury",
    passenger_capacity: 3,
    luggage_capacity: 3,
    base_fare: 65.00,
    per_km_rate: 3.80,
    per_minute_rate: 0.65,
    image_url: "/fleet/first-class.png",
    features: [
      "Ultra-Quiet Cabin",
      "Heated & Massaging Seats",
      "Premium Sound System",
      "Chilled Refreshments",
      "Dedicated Chauffeur"
    ],
    is_active: true,
    created_at: "2026-11-01T00:00:00.000Z",
    updated_at: "2026-11-01T00:00:00.000Z"
  },
  {
    id: "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c03",
    name: "Luxury SUV - Cadillac Escalade",
    category: "suv",
    passenger_capacity: 6,
    luggage_capacity: 6,
    base_fare: 50.00,
    per_km_rate: 3.20,
    per_minute_rate: 0.50,
    image_url: "/fleet/luxury-suv.png",
    features: [
      "Spacious Luggage Trunk",
      "Panoramic Sunroof",
      "Rear Seat Entertainment",
      "All-Wheel Drive",
      "Complimentary Water"
    ],
    is_active: true,
    created_at: "2026-11-01T00:00:00.000Z",
    updated_at: "2026-11-01T00:00:00.000Z"
  },
  {
    id: "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c04",
    name: "Executive Van - Mercedes Sprinter",
    category: "van",
    passenger_capacity: 12,
    luggage_capacity: 12,
    base_fare: 85.00,
    per_km_rate: 4.20,
    per_minute_rate: 0.70,
    image_url: "/fleet/executive-van.png",
    features: [
      "Group Seating",
      "High Ceiling Walk-in",
      "Executive Work Tables",
      "Power Outlets Every Row",
      "Privacy Tinted Glass"
    ],
    is_active: true,
    created_at: "2026-11-01T00:00:00.000Z",
    updated_at: "2026-11-01T00:00:00.000Z"
  },
  {
    id: "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c05",
    name: "Standard Comfort - Toyota Camry Hybrid",
    category: "sedan",
    passenger_capacity: 4,
    luggage_capacity: 3,
    base_fare: 20.00,
    per_km_rate: 1.80,
    per_minute_rate: 0.25,
    image_url: "/fleet/standard-sedan.png",
    features: [
      "Eco-Friendly Hybrid",
      "Spacious Interior",
      "Air Conditioned",
      "USB Charging",
      "Smooth Ride"
    ],
    is_active: true,
    created_at: "2026-11-01T00:00:00.000Z",
    updated_at: "2026-11-01T00:00:00.000Z"
  }
];

export const VALID_CATEGORIES = ['sedan', 'executive', 'luxury', 'suv', 'van'];

export const STANDARD_ADD_ONS = [
  {
    id: "child_seat",
    name: "Child Safety Seat",
    description: "Forward or rear-facing premium child car seat",
    price: 15.00
  },
  {
    id: "meet_greet",
    name: "Airport Meet & Greet",
    description: "Chauffeur waiting inside terminal with name board & luggage assistance",
    price: 25.00
  },
  {
    id: "flight_tracking",
    name: "Flight Delay Tracking & Extra Waiting Time (up to 45 mins)",
    description: "Automatic adjustment for delayed flights with extended complimentary waiting",
    price: 20.00
  },
  {
    id: "extra_stop",
    name: "En-Route Additional Stop",
    description: "One planned intermediate stop along the route",
    price: 15.00
  }
];

