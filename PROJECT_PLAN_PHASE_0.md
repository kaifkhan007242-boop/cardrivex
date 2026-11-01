# Phase 0: Project Planning & Requirements Specification

## 1. Project Overview & Vision
A modern, luxury, and highly responsive multi-vehicle taxi and chauffeur booking web platform. The platform enables customers to book on-demand or scheduled rides across multiple vehicle categories (Sedan, Premium Sedan, Luxury SUV, Van/Executive Shuttle) with dynamic fare calculation, instant confirmation, driver assignment simulation/tracking, and an administrative control panel for fleet and ride management.

---

## 2. Core Feature Scope

### 2.1 Customer Facing (Frontend)
1. **Interactive Ride Booking Engine**:
   - Trip Type: One-way, Round-trip, Hourly/Chauffeur rental.
   - Pickup & Drop-off locations (Address search / Pinpoint support).
   - Date, Pickup Time, Passenger count, and Luggage count.
   - Real-time estimated distance and duration calculation.
2. **Multi-Vehicle Fleet Selection**:
   - Vehicle classes:
     - **Standard Sedan** (e.g., Toyota Camry / Honda Accord) – Affordable, everyday rides.
     - **Executive / Business** (e.g., Mercedes E-Class / BMW 5 Series) – Premium comfort & business travel.
     - **Luxury First-Class** (e.g., Mercedes S-Class / BMW 7 Series) – High-end luxury chauffeur.
     - **SUV / Family** (e.g., Cadillac Escalade / Chevrolet Suburban) – Extra space & family trips.
     - **Executive Van** (e.g., Mercedes Sprinter / V-Class) – Group transfers.
   - Transparent pricing breakdowns (Base fare + Rate/km + Peak/Luggage surcharges).
   - Vehicle features display (Wi-Fi, child seat options, passenger capacity, luggage limit).
3. **Checkout & Guest / Registered Booking**:
   - Passenger details entry with SMS/Email notifications.
   - Add-on services: Child car seat, flight number tracking, extra waiting time, meet & greet.
   - Payment method support: Card/Stripe simulation, Pay on Arrival/Cash to driver.
4. **Booking Confirmation & Live Tracking View**:
   - Unique Booking Reference ID (e.g., `TXI-892401`).
   - Status workflow: `Pending` -> `Confirmed` -> `Driver Assigned` -> `En Route` -> `Completed` / `Cancelled`.
   - Live status stepper, ride summary, driver details card, and downloadable invoice/receipt.
5. **Customer Account Portal (Optional Auth)**:
   - Past rides history, active bookings, rebook with 1 click, saved favorite addresses.

### 2.2 Driver & Admin Operations
1. **Admin / Dispatch Dashboard**:
   - Fleet inventory management (add/edit vehicles, pricing multipliers, maintenance status).
   - Real-time bookings management (Assign drivers, update status, cancel or modify bookings).
   - Analytics (Revenue summary, popular routes, peak booking hours).

---

## 3. Technology Stack & Deployment Architecture

| Layer | Technology | Details / Rationale | Hosting / Deployment |
| :--- | :--- | :--- | :--- |
| **Frontend** | React (v18+) + Vite | Ultra-fast build times, component modularity, modern SPA | Vercel |
| **Styling** | Vanilla CSS / Design Tokens | Tailored design system, sleek dark glassmorphic styling, high visual wow-factor | Included in Frontend |
| **Icons & UI** | Lucide-React | Crisp, professional iconography | Bundled |
| **Backend API** | Node.js + Express | RESTful API, lightweight, robust route middleware, scalable | Render |
| **Database** | Supabase (PostgreSQL) | Relational integrity, built-in row security, real-time subscriptions, secure auth | Supabase Cloud |
| **Environment & Security** | CORS, Helmet, Dotenv, Joi/Zod | Robust validation, strict CORS whitelist, encrypted secrets | Render / Vercel Env Vars |

---

## 4. Database Schema Design (Supabase / PostgreSQL)

### 4.1 Tables
1. **`vehicles`**
   - `id`: UUID (Primary Key, default `gen_random_uuid()`)
   - `name`: VARCHAR(100) (e.g., "Mercedes-Benz E-Class")
   - `category`: VARCHAR(50) (`sedan`, `executive`, `luxury`, `suv`, `van`)
   - `passenger_capacity`: INT
   - `luggage_capacity`: INT
   - `base_fare`: NUMERIC(10, 2)
   - `per_km_rate`: NUMERIC(10, 2)
   - `per_minute_rate`: NUMERIC(10, 2)
   - `image_url`: TEXT
   - `features`: JSONB (e.g., `["Free WiFi", "Leather Seats", "Bottled Water"]`)
   - `is_active`: BOOLEAN DEFAULT true
   - `created_at`: TIMESTAMPTZ DEFAULT NOW()

2. **`bookings`**
   - `id`: UUID (Primary Key, default `gen_random_uuid()`)
   - `booking_reference`: VARCHAR(20) UNIQUE (e.g., `TX-2026-9812`)
   - `customer_name`: VARCHAR(150)
   - `customer_email`: VARCHAR(150)
   - `customer_phone`: VARCHAR(50)
   - `pickup_address`: TEXT
   - `dropoff_address`: TEXT
   - `pickup_date`: DATE
   - `pickup_time`: TIME
   - `trip_type`: VARCHAR(30) (`one_way`, `round_trip`, `hourly`)
   - `vehicle_id`: UUID (Foreign Key -> `vehicles.id`)
   - `distance_km`: NUMERIC(8, 2)
   - `estimated_duration_min`: INT
   - `base_fare`: NUMERIC(10, 2)
   - `add_ons_fare`: NUMERIC(10, 2) DEFAULT 0
   - `total_fare`: NUMERIC(10, 2)
   - `currency`: VARCHAR(10) DEFAULT 'USD'
   - `status`: VARCHAR(30) (`pending`, `confirmed`, `driver_assigned`, `completed`, `cancelled`)
   - `payment_status`: VARCHAR(30) (`pending`, `paid`, `cash_on_trip`)
   - `payment_method`: VARCHAR(50)
   - `flight_number`: VARCHAR(50) NULL
   - `notes`: TEXT NULL
   - `created_at`: TIMESTAMPTZ DEFAULT NOW()
   - `updated_at`: TIMESTAMPTZ DEFAULT NOW()

3. **`drivers` (Fleet Dispatch)**
   - `id`: UUID (Primary Key)
   - `full_name`: VARCHAR(100)
   - `phone`: VARCHAR(50)
   - `vehicle_id`: UUID (Foreign Key -> `vehicles.id`)
   - `rating`: NUMERIC(3, 2) DEFAULT 5.0
   - `status`: VARCHAR(30) (`available`, `on_trip`, `off_duty`)

---

## 5. API Endpoint Specifications (Node.js + Express)

### Fleet & Vehicles
- `GET /api/vehicles`: Get all active vehicle classes with rates and attributes.
- `GET /api/vehicles/:id`: Get vehicle specifications.
- `POST /api/vehicles` (Admin): Add vehicle type.
- `PUT /api/vehicles/:id` (Admin): Update rates or availability.

### Pricing & Estimates
- `POST /api/estimate`: Calculate estimated distance, duration, and vehicle-by-vehicle fares based on pickup & dropoff coordinates or distances.

### Bookings
- `POST /api/bookings`: Create a new booking request. Validates payload, calculates verified server-side total, inserts into DB, generates booking code.
- `GET /api/bookings/:reference`: Fetch public booking details by reference code (for tracking & receipt).
- `GET /api/admin/bookings` (Admin): Fetch list of all bookings with status filter & pagination.
- `PATCH /api/admin/bookings/:id/status` (Admin): Update booking status (`confirmed`, `driver_assigned`, `completed`, `cancelled`).

---

## 6. Monorepo Project Structure Proposal

```
Car Web/
├── client/                     # Frontend (React + Vite)
│   ├── public/
│   │   └── fleet/             # Optimized car images
│   ├── src/
│   │   ├── assets/            # Global brand visual assets
│   │   ├── components/        # UI Components
│   │   │   ├── booking/       # Booking form, step wizards, vehicle selector
│   │   │   ├── common/        # Buttons, modals, navbar, footer, badges
│   │   │   ├── fleet/         # Fleet showcase cards & modal specs
│   │   │   └── tracking/      # Booking status tracker & invoice view
│   │   ├── context/           # Booking & App State Context
│   │   ├── pages/             # Home, Fleet, Booking, Confirmation, Admin
│   │   ├── services/          # API client helpers
│   │   ├── styles/            # CSS variables, typography, glassmorphism
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
│
├── server/                     # Backend (Node.js + Express)
│   ├── src/
│   │   ├── config/            # Supabase client config, env verification
│   │   ├── controllers/       # Vehicle & booking controllers
│   │   ├── middleware/        # Input validation, error handler, CORS
│   │   ├── routes/            # /api/vehicles, /api/bookings, /api/estimate
│   │   ├── services/          # Fare calculation engine & email/notification service
│   │   └── server.js          # Express entry point
│   ├── .env.example
│   ├── package.json
│   └── render.yaml
│
├── docs/                       # Project documentation & schema scripts
│   └── supabase-schema.sql
└── README.md
```

---

## 7. Phased Implementation Roadmap

* **Phase 0 (Current)**: Project Planning, Architecture, Requirements & Tech Spec Approval.
* **Phase 1**: Project Structure, Environment Setup, Supabase DB Schema & Backend Server Skeleton.
* **Phase 2**: Fleet & Vehicle Data API + Dynamic Fare Calculation Service.
* **Phase 3**: Frontend Base Setup (React + Vite, Luxury Design System & Layout).
* **Phase 4**: Interactive Multi-Step Booking Engine & Fleet Category Selector.
* **Phase 5**: Booking Checkout, Add-Ons & Backend Submission Pipeline.
* **Phase 6**: Live Booking Status Tracking & Printable Invoice / Receipt View.
* **Phase 7**: Admin Dispatch Panel (Fleet & Booking Management).
* **Phase 8**: Production Polish, Security Audit & Deployment Configuration (Vercel & Render).

---

## 8. Security & Environment Variable Isolation
- **Client**: Only public frontend variables (`VITE_API_BASE_URL`, optional public tokens) exposed via `.env`.
- **Server**: Secrets (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SECRET_KEY`, `PORT`) strictly confined to `server/.env` and never checked into Git.
- **Git**: `.gitignore` will strictly exclude `.env`, `.env.local`, `node_modules`, and build artifacts.
