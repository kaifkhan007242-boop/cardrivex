import { useCallback } from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export function useAdminApi() {
  const { token, logout } = useAdminAuth();

  const request = useCallback(async (endpoint, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    };

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers
      });

      // Handle 401: session revoked or expired
      if (res.status === 401) {
        console.warn('[useAdminApi] Unauthorized or session revoked. Logging out...');
        await logout();
        return { success: false, error: 'UNAUTHORIZED', message: 'Session expired or revoked' };
      }

      const json = await res.json();
      return json;
    } catch (err) {
      console.error(`[useAdminApi] Request failed for ${endpoint}:`, err);
      return {
        success: false,
        error: 'NETWORK_ERROR',
        message: 'Could not connect to backend server'
      };
    }
  }, [token, logout]);

  // Dashboard Stats
  const getDashboardStats = useCallback(() => {
    return request('/admin/dashboard/stats');
  }, [request]);

  // Bookings
  const getBookings = useCallback((params = {}) => {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.search) query.append('search', params.search);
    if (params.startDate) query.append('startDate', params.startDate);
    if (params.endDate) query.append('endDate', params.endDate);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    return request(`/admin/bookings?${query.toString()}`);
  }, [request]);

  const getBooking = useCallback((id) => {
    return request(`/admin/bookings/${id}`);
  }, [request]);

  const updateBookingStatus = useCallback((id, status, reason = '') => {
    return request(`/admin/bookings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason })
    });
  }, [request]);

  const assignDriver = useCallback((bookingId, driverId, vehicleId) => {
    return request(`/admin/bookings/${bookingId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ driverId, vehicleId })
    });
  }, [request]);

  // Drivers
  const getDrivers = useCallback((params = {}) => {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.search) query.append('search', params.search);
    return request(`/admin/drivers?${query.toString()}`);
  }, [request]);

  const getDriver = useCallback((id) => {
    return request(`/admin/drivers/${id}`);
  }, [request]);

  const updateDriverStatus = useCallback((id, status, notes) => {
    return request(`/admin/drivers/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes })
    });
  }, [request]);

  const createDriver = useCallback((data) => {
    return request('/admin/drivers', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }, [request]);

  // Fleet / Vehicles
  const getVehicles = useCallback((params = {}) => {
    const query = new URLSearchParams();
    if (params.category) query.append('category', params.category);
    if (params.status) query.append('status', params.status);
    return request(`/admin/vehicles?${query.toString()}`);
  }, [request]);

  const updateVehicleStatus = useCallback((id, isActive) => {
    return request(`/admin/vehicles/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive })
    });
  }, [request]);

  // Audit Logs
  const getAuditLogs = useCallback((params = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    if (params.action) query.append('action', params.action);
    return request(`/admin/audit-logs?${query.toString()}`);
  }, [request]);

  return {
    getDashboardStats,
    getBookings,
    getBooking,
    updateBookingStatus,
    assignDriver,
    getDrivers,
    getDriver,
    updateDriverStatus,
    createDriver,
    getVehicles,
    updateVehicleStatus,
    getAuditLogs
  };
}

