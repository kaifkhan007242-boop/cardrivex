import * as adminService from '../services/adminService.js';

/**
 * Admin Login Controller
 */
export async function login(req, res) {
  try {
    const { username, password } = req.body || {};
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await adminService.loginAdmin({
      username,
      password,
      ipAddress,
      userAgent
    });

    if (!result.success) {
      return res.status(result.status || 401).json(result);
    }

    return res.status(200).json(result);
  } catch (err) {
    console.error('[adminController.login] Error:', err);
    return res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message: 'Unexpected server error during authentication'
    });
  }
}

/**
 * Admin Logout Controller (Idempotent denylist write)
 */
export async function logout(req, res) {
  try {
    const admin = req.admin;
    if (admin && admin.jti) {
      await adminService.revokeToken(
        admin.jti,
        admin.id,
        admin.expiresAt,
        'ADMIN_VOLUNTARY_LOGOUT'
      );

      await adminService.logAdminAction({
        adminId: admin.id,
        adminUsername: admin.username,
        action: 'ADMIN_LOGOUT',
        targetType: 'AUTH',
        targetId: admin.id,
        details: { jti: admin.jti },
        ipAddress: admin.ipAddress
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Successfully logged out and session revoked'
    });
  } catch (err) {
    console.error('[adminController.logout] Error:', err);
    return res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message: 'Failed to process logout'
    });
  }
}

/**
 * Get Authenticated Admin Identity
 */
export async function getMe(req, res) {
  try {
    return res.status(200).json({
      success: true,
      admin: {
        id: req.admin.id,
        username: req.admin.username,
        displayName: req.admin.displayName,
        role: req.admin.role,
        tokenVersion: req.admin.tokenVersion
      }
    });
  } catch (err) {
    console.error('[adminController.getMe] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

/**
 * Change Administrator Password
 */
export async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body || {};
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';

    const result = await adminService.changePassword({
      adminId: req.admin.id,
      currentPassword,
      newPassword,
      ipAddress
    });

    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }

    return res.status(200).json(result);
  } catch (err) {
    console.error('[adminController.changePassword] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

/**
 * Dashboard Overview & KPI Metrics
 */
export async function getDashboardStats(req, res) {
  try {
    const result = await adminService.getDashboardStats();
    return res.status(200).json(result);
  } catch (err) {
    console.error('[adminController.getDashboardStats] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

/**
 * Query Bookings
 */
export async function getBookings(req, res) {
  try {
    const { status, search, startDate, endDate, page, limit } = req.query;
    const result = await adminService.getBookings({
      status,
      search,
      startDate,
      endDate,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 15
    });
    return res.status(200).json(result);
  } catch (err) {
    console.error('[adminController.getBookings] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

/**
 * Get Booking by ID
 */
export async function getBookingDetails(req, res) {
  try {
    const { id } = req.params;
    const booking = await adminService.getBookingById(id);
    if (!booking) {
      return res.status(404).json({ success: false, error: 'BOOKING_NOT_FOUND', message: 'Booking not found' });
    }
    return res.status(200).json({ success: true, data: booking });
  } catch (err) {
    console.error('[adminController.getBookingDetails] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

/**
 * Update Booking Status Workflow
 */
export async function updateBookingStatus(req, res) {
  try {
    const { id } = req.params;
    const { status, reason } = req.body || {};
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';

    const result = await adminService.updateBookingStatus({
      bookingId: id,
      newStatus: status,
      reason,
      adminUser: req.admin,
      ipAddress
    });

    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }

    return res.status(200).json(result);
  } catch (err) {
    console.error('[adminController.updateBookingStatus] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

/**
 * Query Drivers
 */
export async function getDrivers(req, res) {
  try {
    const { status, search } = req.query;
    const result = await adminService.getDrivers({ status, search });
    return res.status(200).json(result);
  } catch (err) {
    console.error('[adminController.getDrivers] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

/**
 * Get Driver Details
 */
export async function getDriverDetails(req, res) {
  try {
    const { id } = req.params;
    const driver = await adminService.getDriverById(id);
    if (!driver) {
      return res.status(404).json({ success: false, error: 'DRIVER_NOT_FOUND', message: 'Driver not found' });
    }
    return res.status(200).json({ success: true, data: driver });
  } catch (err) {
    console.error('[adminController.getDriverDetails] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

/**
 * Update Driver Status
 */
export async function updateDriverStatus(req, res) {
  try {
    const { id } = req.params;
    const { status, notes } = req.body || {};
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';

    const result = await adminService.updateDriverStatus({
      driverId: id,
      status,
      notes,
      adminUser: req.admin,
      ipAddress
    });

    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }

    return res.status(200).json(result);
  } catch (err) {
    console.error('[adminController.updateDriverStatus] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

/**
 * Create New Driver
 */
export async function createDriver(req, res) {
  try {
    const { fullName, licenseNumber, phone, notes } = req.body || {};
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';

    const result = await adminService.createDriver({
      fullName,
      licenseNumber,
      phone,
      notes
    }, req.admin, ipAddress);

    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }

    return res.status(201).json(result);
  } catch (err) {
    console.error('[adminController.createDriver] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

/**
 * Dispatch: Assign Driver to Booking with Interval Conflict Check
 */
export async function assignDriver(req, res) {
  try {
    const { id } = req.params; // booking id
    const { driverId, vehicleId } = req.body || {};
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';

    if (!driverId) {
      return res.status(400).json({ success: false, error: 'BAD_REQUEST', message: 'driverId is required' });
    }

    const result = await adminService.assignDriverToBooking({
      bookingId: id,
      driverId,
      vehicleId,
      adminUser: req.admin,
      ipAddress
    });

    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }

    return res.status(200).json(result);
  } catch (err) {
    console.error('[adminController.assignDriver] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

/**
 * Query Vehicles
 */
export async function getVehicles(req, res) {
  try {
    const { category, status } = req.query;
    const result = await adminService.getVehicles({ category, status });
    return res.status(200).json(result);
  } catch (err) {
    console.error('[adminController.getVehicles] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

/**
 * Update Vehicle Active Status
 */
export async function updateVehicleStatus(req, res) {
  try {
    const { id } = req.params;
    const { isActive } = req.body || {};
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';

    const result = await adminService.updateVehicleStatus({
      vehicleId: id,
      isActive,
      adminUser: req.admin,
      ipAddress
    });

    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }

    return res.status(200).json(result);
  } catch (err) {
    console.error('[adminController.updateVehicleStatus] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

/**
 * Query Audit Logs
 */
export async function getAuditLogs(req, res) {
  try {
    const { page, limit, action, adminId } = req.query;
    const result = await adminService.getAuditLogs({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
      action,
      adminId
    });
    return res.status(200).json(result);
  } catch (err) {
    console.error('[adminController.getAuditLogs] Error:', err);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR' });
  }
}

