import express from 'express';
import rateLimit from 'express-rate-limit';
import { adminAuth, adminLogoutAuth, requireRole } from '../middleware/adminAuth.js';
import * as adminController from '../controllers/adminController.js';

const router = express.Router();

// Rate limiter for authentication endpoints: 10 attempts per 15 minutes
const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many authentication attempts. Please retry after 15 minutes.'
  }
});

// ==========================================
// PUBLIC / AUTHENTICATION ROUTES
// ==========================================
router.post('/login', loginRateLimiter, adminController.login);
router.post('/logout', adminLogoutAuth, adminController.logout);

// ==========================================
// PROTECTED ADMIN PROFILE & SESSIONS
// ==========================================
router.get('/me', adminAuth, adminController.getMe);
router.post('/change-password', adminAuth, adminController.changePassword);

// ==========================================
// DASHBOARD & ANALYTICS
// ==========================================
router.get('/dashboard/stats', adminAuth, adminController.getDashboardStats);

// ==========================================
// BOOKING MANAGEMENT
// ==========================================
router.get('/bookings', adminAuth, adminController.getBookings);
router.get('/bookings/:id', adminAuth, adminController.getBookingDetails);
router.patch('/bookings/:id/status', adminAuth, adminController.updateBookingStatus);
router.post('/bookings/:id/assign', adminAuth, adminController.assignDriver);

// ==========================================
// DRIVER MANAGEMENT
// ==========================================
router.get('/drivers', adminAuth, adminController.getDrivers);
router.get('/drivers/:id', adminAuth, adminController.getDriverDetails);
router.post('/drivers', adminAuth, requireRole(['super_admin', 'fleet_manager']), adminController.createDriver);
router.patch('/drivers/:id/status', adminAuth, adminController.updateDriverStatus);

// ==========================================
// VEHICLE / FLEET MANAGEMENT
// ==========================================
router.get('/vehicles', adminAuth, adminController.getVehicles);
router.patch('/vehicles/:id/status', adminAuth, requireRole(['super_admin', 'fleet_manager']), adminController.updateVehicleStatus);

// ==========================================
// AUDIT LOGS (Super Admin only)
// ==========================================
router.get('/audit-logs', adminAuth, requireRole(['super_admin']), adminController.getAuditLogs);

export default router;

