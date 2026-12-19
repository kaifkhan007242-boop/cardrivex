import { Router } from 'express';
import { createBooking, getBookingByRef } from '../controllers/bookingController.js';

const router = Router();

// POST /api/bookings — Submit a new booking reservation
router.post('/', createBooking);

// GET /api/bookings/:reference — Retrieve booking by reference (customer-facing, safe fields only)
router.get('/:reference', getBookingByRef);

export default router;

