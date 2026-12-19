import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import supabase, { isSupabaseConfigured } from '../config/supabase.js';
import { FALLBACK_VEHICLES } from '../config/fallbackData.js';

const JWT_SECRET = process.env.ADMIN_JWT_SECRET || process.env.JWT_SECRET || (
  process.env.NODE_ENV === 'production'
    ? (() => { throw new Error('FATAL: ADMIN_JWT_SECRET must be set in production.'); })()
    : 'CardriveX_Super_Secret_Admin_JWT_Key_2026_Minimum_32_Chars!'
);
const JWT_ISSUER = 'cardrivex-admin';
const JWT_AUDIENCE = 'cardrivex-admin-portal';
const JWT_EXPIRES_IN = '8h';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// True whenever live Supabase client is configured and available
const useSupabase = () => Boolean(isSupabaseConfigured && supabase);

// In-memory mock fallback is strictly restricted to development when Supabase is not configured
const allowDevFallback = () => {
  if (useSupabase()) return false;
  if (process.env.NODE_ENV === 'development') {
    console.warn('[adminService] WARNING: Supabase not configured — using in-memory dev fallback store.');
    return true;
  }
  return false;
};

const requireSupabaseOrFallback = (fnName) => {
  if (useSupabase()) return 'supabase';
  if (allowDevFallback()) return 'memory';
  const err = new Error(`[adminService.${fnName}] Live Supabase database is required in ${process.env.NODE_ENV || 'unknown'} mode.`);
  err.statusCode = 503;
  throw err;
};

// Map live Supabase booking row (+ embedded vehicle/driver) into Admin UI-compatible DTO
function formatBookingRow(row) {
  if (!row) return null;
  const { vehicles, drivers, ...rest } = row;
  return {
    ...rest,
    vehicle_name: rest.vehicle_name || vehicles?.name || null,
    category: rest.category || vehicles?.category || null,
    assigned_driver_name: rest.assigned_driver_name || drivers?.full_name || null
  };
}

// Map live Supabase audit row into Admin UI-compatible DTO (keeps both DB & UI field names)
function formatAuditRow(row) {
  if (!row) return null;
  const { admin_users, ...rest } = row;
  return {
    ...rest,
    admin_username: rest.admin_username || admin_users?.username || (rest.admin_id ? String(rest.admin_id).slice(0, 8) : 'system'),
    target_type: rest.entity_type || rest.target_type || 'SYSTEM',
    target_id: rest.entity_id || rest.target_id || null,
    details: rest.new_values ?? rest.details ?? {}
  };
}

// Sanitize PostgREST .or() search input so commas/parens cannot alter filter syntax
function sanitizeSearchTerm(raw) {
  return String(raw || '').replace(/[,()*%\\]/g, ' ').trim();
}

// ==========================================
// IN-MEMORY RESILIENT STORE FOR LOCAL DEV/MOCK
// ==========================================

const SEED_PASSWORD_HASH = bcrypt.hashSync('AdminPassword123!', 12);

const inMemoryAdmins = [
  {
    id: 'e81a3e6c-7f02-4b68-9d8a-92147f7d1001',
    username: 'admin',
    password_hash: SEED_PASSWORD_HASH,
    role: 'super_admin',
    display_name: 'Lead Dispatch Administrator',
    token_version: 1,
    failed_login_attempts: 0,
    locked_until: null,
    is_active: true,
    last_login_at: new Date().toISOString(),
    created_at: new Date('2026-11-01T00:00:00Z').toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'e81a3e6c-7f02-4b68-9d8a-92147f7d1002',
    username: 'dispatcher1',
    password_hash: SEED_PASSWORD_HASH,
    role: 'dispatcher',
    display_name: 'Senior Shift Dispatcher',
    token_version: 1,
    failed_login_attempts: 0,
    locked_until: null,
    is_active: true,
    last_login_at: null,
    created_at: new Date('2026-11-02T00:00:00Z').toISOString(),
    updated_at: new Date().toISOString()
  }
];

const inMemoryRevokedTokens = new Set(); // Store JTI strings

const inMemoryDrivers = [
  {
    id: 'd1a2b3c4-0001-4b68-9d8a-000000000001',
    full_name: 'Rajesh Sharma',
    license_number: 'DL-04-2019-001234',
    phone: '+91 98765 43210',
    status: 'available', // available, assigned, on_trip, off_duty
    is_active: true,
    notes: 'Airport transfer specialist with 8+ years luxury chauffeur experience.',
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z'
  },
  {
    id: 'd1a2b3c4-0002-4b68-9d8a-000000000002',
    full_name: 'Vikram Singh',
    license_number: 'DL-01-2021-009876',
    phone: '+91 98111 22334',
    status: 'available',
    is_active: true,
    notes: 'Fluent English speaking chauffeur, VIP delegation certified.',
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z'
  },
  {
    id: 'd1a2b3c4-0003-4b68-9d8a-000000000003',
    full_name: 'Amit Verma',
    license_number: 'HR-26-2020-004567',
    phone: '+91 99990 11223',
    status: 'off_duty',
    is_active: true,
    notes: 'Scheduled night rest period.',
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z'
  },
  {
    id: 'd1a2b3c4-0004-4b68-9d8a-000000000004',
    full_name: 'Suresh Kumar',
    license_number: 'UP-16-2018-007890',
    phone: '+91 98712 34567',
    status: 'assigned',
    is_active: true,
    notes: 'Assigned to Agra VIP Tour CDX-2026-7C303.',
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z'
  }
];

const inMemoryVehicles = FALLBACK_VEHICLES.map(v => ({ ...v }));

const inMemoryBookings = [
  {
    id: 'b1111111-2222-3333-4444-555555555501',
    booking_reference: 'CDX-2026-9A101',
    customer_name: 'Aditya Singhania',
    customer_email: 'aditya.singhania@corp.in',
    customer_phone: '+91 98200 12345',
    pickup_address: 'Indira Gandhi International Airport, Terminal 3, New Delhi',
    dropoff_address: 'DLF Cyber City, Building 10, Gurugram, Haryana',
    pickup_date: '2026-11-15',
    pickup_time: '14:30',
    trip_type: 'one_way',
    vehicle_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c01',
    category: 'executive',
    vehicle_name: 'Executive Sedan - Mercedes E-Class',
    passenger_count: 2,
    luggage_count: 2,
    selected_add_ons: ['meet_greet', 'flight_tracking'],
    flight_number: 'AI-102',
    special_requests: 'English speaking driver requested with bottled cold sparkling water.',
    total_fare: 4500.00,
    currency: 'INR',
    status: 'confirmed', // pending, confirmed, driver_assigned, completed, cancelled
    payment_status: 'pending',
    payment_method: 'cash',
    assigned_driver_id: null,
    assigned_driver_name: null,
    created_at: new Date('2026-11-10T10:00:00Z').toISOString(),
    updated_at: new Date('2026-11-10T10:30:00Z').toISOString()
  },
  {
    id: 'b1111111-2222-3333-4444-555555555502',
    booking_reference: 'CDX-2026-8B202',
    customer_name: 'Pooja Kashyap',
    customer_email: 'pooja.k@startup.io',
    customer_phone: '+91 99100 88776',
    pickup_address: 'JW Marriott Hotel, Aerocity, New Delhi',
    dropoff_address: 'Sector 62, Electronic City, Noida, Uttar Pradesh',
    pickup_date: '2026-11-16',
    pickup_time: '09:00',
    trip_type: 'round_trip',
    return_date: '2026-11-16',
    return_time: '18:00',
    vehicle_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c02',
    category: 'luxury',
    vehicle_name: 'First Class Luxury - Mercedes S-Class',
    passenger_count: 1,
    luggage_count: 1,
    selected_add_ons: ['meet_greet'],
    flight_number: null,
    special_requests: 'Quiet ride mode preferred.',
    total_fare: 12500.00,
    currency: 'INR',
    status: 'pending',
    payment_status: 'pending',
    payment_method: 'cash',
    assigned_driver_id: null,
    assigned_driver_name: null,
    created_at: new Date('2026-11-10T12:00:00Z').toISOString(),
    updated_at: new Date('2026-11-10T12:00:00Z').toISOString()
  },
  {
    id: 'b1111111-2222-3333-4444-555555555503',
    booking_reference: 'CDX-2026-7C303',
    customer_name: 'Michael Richardson',
    customer_email: 'michael.r@globaltour.com',
    customer_phone: '+44 7700 900123',
    pickup_address: 'The Imperial Hotel, Janpath, Connaught Place, New Delhi',
    dropoff_address: 'Taj Mahal Eastern Gate, Agra, Uttar Pradesh',
    pickup_date: '2026-11-14',
    pickup_time: '06:00',
    trip_type: 'hourly',
    duration_hours: 12,
    vehicle_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c03',
    category: 'suv',
    vehicle_name: 'Luxury SUV - Cadillac Escalade',
    passenger_count: 4,
    luggage_count: 4,
    selected_add_ons: ['child_seat', 'extra_stop'],
    flight_number: null,
    special_requests: 'Tour of Taj Mahal and Fatehpur Sikri with return in evening.',
    total_fare: 24000.00,
    currency: 'INR',
    status: 'driver_assigned',
    payment_status: 'pending',
    payment_method: 'cash',
    assigned_driver_id: 'd1a2b3c4-0004-4b68-9d8a-000000000004',
    assigned_driver_name: 'Suresh Kumar',
    created_at: new Date('2026-11-09T08:00:00Z').toISOString(),
    updated_at: new Date('2026-11-09T09:15:00Z').toISOString()
  },
  {
    id: 'b1111111-2222-3333-4444-555555555504',
    booking_reference: 'CDX-2026-6D404',
    customer_name: 'Rohan Mehra',
    customer_email: 'rohan.mehra@delhicapital.com',
    customer_phone: '+91 98105 55443',
    pickup_address: 'Vasant Vihar Club, New Delhi',
    dropoff_address: 'Select Citywalk Mall, Saket, New Delhi',
    pickup_date: '2026-11-09',
    pickup_time: '18:00',
    trip_type: 'one_way',
    vehicle_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c05',
    category: 'sedan',
    vehicle_name: 'Standard Comfort - Toyota Camry Hybrid',
    passenger_count: 2,
    luggage_count: 0,
    selected_add_ons: [],
    flight_number: null,
    special_requests: null,
    total_fare: 1800.00,
    currency: 'INR',
    status: 'completed',
    payment_status: 'paid',
    payment_method: 'cash',
    assigned_driver_id: 'd1a2b3c4-0001-4b68-9d8a-000000000001',
    assigned_driver_name: 'Rajesh Sharma',
    created_at: new Date('2026-11-08T15:00:00Z').toISOString(),
    updated_at: new Date('2026-11-09T19:30:00Z').toISOString()
  },
  {
    id: 'b1111111-2222-3333-4444-555555555505',
    booking_reference: 'CDX-2026-5E505',
    customer_name: 'Kavita Menon',
    customer_email: 'kavita.m@eventsindia.org',
    customer_phone: '+91 97112 88442',
    pickup_address: 'India Expo Mart, Greater Noida',
    dropoff_address: 'The Oberoi, New Delhi',
    pickup_date: '2026-11-08',
    pickup_time: '11:00',
    trip_type: 'one_way',
    vehicle_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c04',
    category: 'van',
    vehicle_name: 'Executive Van - Mercedes Sprinter',
    passenger_count: 8,
    luggage_count: 8,
    selected_add_ons: [],
    flight_number: null,
    special_requests: 'Conference guest delegate transport',
    total_fare: 8500.00,
    currency: 'INR',
    status: 'cancelled',
    payment_status: 'cancelled',
    payment_method: 'cash',
    assigned_driver_id: null,
    assigned_driver_name: null,
    created_at: new Date('2026-11-07T11:00:00Z').toISOString(),
    updated_at: new Date('2026-11-07T14:20:00Z').toISOString()
  }
];

const inMemoryDispatchIntervals = [
  {
    id: 'i1111111-0001-4444-8888-000000000001',
    booking_id: 'b1111111-2222-3333-4444-555555555503',
    driver_id: 'd1a2b3c4-0004-4b68-9d8a-000000000004',
    vehicle_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c03',
    leg_type: 'outbound',
    interval_start: '2026-11-14T05:30:00.000Z',
    interval_end: '2026-11-14T18:30:00.000Z',
    status: 'scheduled'
  }
];

const inMemoryAuditLogs = [
  {
    id: 'a1111111-0001-4b68-9d8a-000000000001',
    admin_id: 'e81a3e6c-7f02-4b68-9d8a-92147f7d1001',
    admin_username: 'admin',
    action: 'DISPATCH_ASSIGN',
    target_type: 'BOOKING',
    target_id: 'b1111111-2222-3333-4444-555555555503',
    details: {
      booking_reference: 'CDX-2026-7C303',
      driver_name: 'Suresh Kumar',
      vehicle_name: 'Luxury SUV - Cadillac Escalade'
    },
    ip_address: '127.0.0.1',
    created_at: new Date('2026-11-09T09:15:00Z').toISOString()
  },
  {
    id: 'a1111111-0002-4b68-9d8a-000000000002',
    admin_id: 'e81a3e6c-7f02-4b68-9d8a-92147f7d1001',
    admin_username: 'admin',
    action: 'STATUS_CHANGE',
    target_type: 'BOOKING',
    target_id: 'b1111111-2222-3333-4444-555555555501',
    details: {
      booking_reference: 'CDX-2026-9A101',
      old_status: 'pending',
      new_status: 'confirmed'
    },
    ip_address: '127.0.0.1',
    created_at: new Date('2026-11-10T10:30:00Z').toISOString()
  }
];

// Helper: UTF-8 Byte Length Validator
export function validatePasswordBytes(password) {
  if (typeof password !== 'string') return false;
  const bytes = Buffer.byteLength(password, 'utf8');
  return bytes >= 10 && bytes <= 72;
}

// ==========================================
// AUTHENTICATION & SESSION MANAGEMENT
// ==========================================

export async function getAdminById(id) {
  if (!id || !UUID_REGEX.test(id)) return null;
  const mode = requireSupabaseOrFallback('getAdminById');

  if (mode === 'supabase') {
    const { data, error } = await supabase
      .from('admin_users')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('[adminService.getAdminById] Supabase error:', error.message);
      throw new Error('Failed to load administrator account');
    }
    return data || null;
  }

  const admin = inMemoryAdmins.find(a => a.id === id);
  return admin ? { ...admin } : null;
}

export async function getAdminByUsername(username) {
  if (!username) return null;
  const normalized = username.trim().toLowerCase();
  const mode = requireSupabaseOrFallback('getAdminByUsername');

  if (mode === 'supabase') {
    const { data, error } = await supabase
      .from('admin_users')
      .select('*')
      .ilike('username', normalized)
      .maybeSingle();

    if (error) {
      console.error('[adminService.getAdminByUsername] Supabase error:', error.message);
      throw new Error('Failed to query administrator account');
    }
    return data || null;
  }

  const admin = inMemoryAdmins.find(a => a.username.toLowerCase() === normalized);
  return admin ? { ...admin } : null;
}

export async function isTokenRevoked(jti) {
  if (!jti) return true;
  const mode = requireSupabaseOrFallback('isTokenRevoked');

  if (mode === 'supabase') {
    const { data, error } = await supabase
      .from('admin_revoked_tokens')
      .select('jti')
      .eq('jti', jti)
      .maybeSingle();

    if (error) {
      // Fail-closed: if denylist check fails, treat request as unauthorized rather than silently bypassing revocation
      console.error('[adminService.isTokenRevoked] Supabase error:', error.message);
      throw new Error('Failed to verify token revocation state');
    }
    return Boolean(data);
  }

  return inMemoryRevokedTokens.has(jti);
}

/**
 * BUG 1 FIX:
 * Matches remote public.admin_revoked_tokens schema EXACTLY:
 *   jti (PK), expires_at (TIMESTAMPTZ), revoked_at (DEFAULT clock_timestamp()).
 * Extra columns (admin_id, revocation_reason) removed so upsert persists cleanly.
 */
export async function revokeToken(jti, _adminId, expiresAt) {
  if (!jti) return false;
  const expiryIso = expiresAt || new Date(Date.now() + 8 * 3600 * 1000).toISOString();
  const mode = requireSupabaseOrFallback('revokeToken');

  if (mode === 'supabase') {
    const { error } = await supabase
      .from('admin_revoked_tokens')
      .upsert(
        [{ jti, expires_at: expiryIso }],
        { onConflict: 'jti' }
      );

    if (error) {
      console.error('[adminService.revokeToken] Supabase upsert error:', error.message);
      throw new Error(`Failed to revoke session token: ${error.message}`);
    }
    return true;
  }

  inMemoryRevokedTokens.add(jti);
  return true;
}

export async function loginAdmin({ username, password, ipAddress, userAgent }) {
  if (!username || !password) {
    return { success: false, status: 400, error: 'INVALID_CREDENTIALS', message: 'Username and password are required' };
  }

  if (!validatePasswordBytes(password)) {
    return {
      success: false,
      status: 401,
      error: 'INVALID_CREDENTIALS',
      message: 'Invalid username or password length'
    };
  }

  const admin = await getAdminByUsername(username);
  if (!admin) {
    return { success: false, status: 401, error: 'INVALID_CREDENTIALS', message: 'Invalid username or password' };
  }

  if (!admin.is_active) {
    return { success: false, status: 403, error: 'ADMIN_DEACTIVATED', message: 'Account is deactivated' };
  }

  if (admin.locked_until && new Date(admin.locked_until) > new Date()) {
    const minutesRemaining = Math.ceil((new Date(admin.locked_until) - new Date()) / 60000);
    return {
      success: false,
      status: 423,
      error: 'ACCOUNT_LOCKED',
      message: `Account temporarily locked due to multiple failed attempts. Try again in ${minutesRemaining} minute(s).`
    };
  }

  const isMatch = await bcrypt.compare(password, admin.password_hash);
  const mode = requireSupabaseOrFallback('loginAdmin');

  if (!isMatch) {
    const newAttempts = (admin.failed_login_attempts || 0) + 1;
    const lockedUntil = newAttempts >= 5
      ? new Date(Date.now() + 15 * 60 * 1000).toISOString()
      : null;

    if (mode === 'supabase') {
      const { error } = await supabase
        .from('admin_users')
        .update({ failed_login_attempts: newAttempts, locked_until: lockedUntil })
        .eq('id', admin.id);
      if (error) {
        console.error('[adminService.loginAdmin] Failed login update error:', error.message);
      }
    } else {
      const memAdmin = inMemoryAdmins.find(a => a.id === admin.id);
      if (memAdmin) {
        memAdmin.failed_login_attempts = newAttempts;
        memAdmin.locked_until = lockedUntil;
      }
    }

    if (lockedUntil) {
      return {
        success: false,
        status: 423,
        error: 'ACCOUNT_LOCKED',
        message: 'Account locked for 15 minutes due to 5 consecutive failed login attempts.'
      };
    }

    return {
      success: false,
      status: 401,
      error: 'INVALID_CREDENTIALS',
      message: `Invalid username or password. (${5 - newAttempts} attempt(s) remaining)`
    };
  }

  const nowIso = new Date().toISOString();
  if (mode === 'supabase') {
    const { error } = await supabase
      .from('admin_users')
      .update({ failed_login_attempts: 0, locked_until: null, last_login_at: nowIso })
      .eq('id', admin.id);
    if (error) {
      console.error('[adminService.loginAdmin] Reset lockout error:', error.message);
    }
  } else {
    const memAdmin = inMemoryAdmins.find(a => a.id === admin.id);
    if (memAdmin) {
      memAdmin.failed_login_attempts = 0;
      memAdmin.locked_until = null;
      memAdmin.last_login_at = nowIso;
    }
  }

  const jti = crypto.randomUUID();
  const token = jwt.sign(
    {
      sub: admin.id,
      username: admin.username,
      role: admin.role,
      tver: admin.token_version,
      jti
    },
    JWT_SECRET,
    {
      algorithm: 'HS256',
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      expiresIn: JWT_EXPIRES_IN
    }
  );

  await logAdminAction({
    adminId: admin.id,
    adminUsername: admin.username,
    action: 'ADMIN_LOGIN',
    targetType: 'AUTH',
    targetId: admin.id,
    details: { username: admin.username, role: admin.role },
    ipAddress,
    userAgent
  });

  return {
    success: true,
    token,
    admin: {
      id: admin.id,
      username: admin.username,
      displayName: admin.display_name,
      role: admin.role,
      tokenVersion: admin.token_version,
      lastLoginAt: nowIso
    }
  };
}

export async function changePassword({ adminId, currentPassword, newPassword, ipAddress, userAgent }) {
  if (!currentPassword || !newPassword) {
    return { success: false, status: 400, error: 'BAD_REQUEST', message: 'Current and new password are required' };
  }

  if (!validatePasswordBytes(currentPassword) || !validatePasswordBytes(newPassword)) {
    return {
      success: false,
      status: 400,
      error: 'INVALID_PASSWORD_LENGTH',
      message: 'Password must be between 10 and 72 UTF-8 bytes'
    };
  }

  const admin = await getAdminById(adminId);
  if (!admin) {
    return { success: false, status: 404, error: 'ADMIN_NOT_FOUND', message: 'Administrator not found' };
  }

  const isCurrentMatch = await bcrypt.compare(currentPassword, admin.password_hash);
  if (!isCurrentMatch) {
    return { success: false, status: 401, error: 'INVALID_CURRENT_PASSWORD', message: 'Current password does not match' };
  }

  const newHash = await bcrypt.hash(newPassword, 12);
  const newTokenVersion = (admin.token_version || 1) + 1;
  const nowIso = new Date().toISOString();
  const mode = requireSupabaseOrFallback('changePassword');

  if (mode === 'supabase') {
    const { error } = await supabase
      .from('admin_users')
      .update({ password_hash: newHash, token_version: newTokenVersion, updated_at: nowIso })
      .eq('id', adminId);

    if (error) {
      console.error('[adminService.changePassword] Supabase error:', error.message);
      return { success: false, status: 500, error: 'DB_ERROR', message: 'Failed to update password' };
    }
  } else {
    const memAdmin = inMemoryAdmins.find(a => a.id === adminId);
    if (memAdmin) {
      memAdmin.password_hash = newHash;
      memAdmin.token_version = newTokenVersion;
      memAdmin.updated_at = nowIso;
    }
  }

  await logAdminAction({
    adminId: admin.id,
    adminUsername: admin.username,
    action: 'PASSWORD_ROTATED',
    targetType: 'AUTH',
    targetId: admin.id,
    oldValues: { token_version: admin.token_version },
    details: { token_version_incremented_to: newTokenVersion },
    ipAddress,
    userAgent
  });

  return {
    success: true,
    message: 'Password rotated successfully. All existing active sessions have been invalidated.'
  };
}

// ==========================================
// AUDIT LOGGING (BUG 2 FIX)
// ==========================================

/**
 * Matches remote public.admin_audit_logs schema EXACTLY:
 *   id, admin_id (UUID|null), action, entity_type, entity_id (UUID|null),
 *   old_values (JSONB), new_values (JSONB), ip_address, user_agent, created_at.
 */
export async function logAdminAction({
  adminId,
  adminUsername,
  action,
  targetType,
  targetId,
  oldValues = {},
  details = {},
  ipAddress,
  userAgent = null
}) {
  const validAdminId = adminId && UUID_REGEX.test(String(adminId)) ? String(adminId) : null;
  const validEntityId = targetId && UUID_REGEX.test(String(targetId)) ? String(targetId) : null;

  const dbRecord = {
    id: crypto.randomUUID(),
    admin_id: validAdminId,
    action: String(action || 'UNKNOWN_ACTION').slice(0, 80),
    entity_type: String(targetType || 'SYSTEM').slice(0, 40),
    entity_id: validEntityId,
    old_values: oldValues && typeof oldValues === 'object' ? oldValues : {},
    new_values: details && typeof details === 'object' ? details : {},
    ip_address: ipAddress ? String(ipAddress).slice(0, 45) : '127.0.0.1',
    user_agent: userAgent ? String(userAgent) : null
  };

  const mode = requireSupabaseOrFallback('logAdminAction');

  if (mode === 'supabase') {
    const { data, error } = await supabase
      .from('admin_audit_logs')
      .insert([dbRecord])
      .select('*, admin_users(username)')
      .single();

    if (error) {
      // Never swallow silently — surface exact Supabase error in server logs
      console.error('[adminService.logAdminAction] Supabase insert error:', error.code, error.message);
      return formatAuditRow({ ...dbRecord, admin_username: adminUsername || 'system', created_at: new Date().toISOString() });
    }

    return formatAuditRow({ ...data, admin_username: adminUsername || data.admin_users?.username });
  }

  const memEntry = formatAuditRow({
    ...dbRecord,
    admin_username: adminUsername || 'system',
    created_at: new Date().toISOString()
  });
  inMemoryAuditLogs.unshift(memEntry);
  return memEntry;
}

export async function getAuditLogs({ page = 1, limit = 20, action = null, adminId = null } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const offset = (safePage - 1) * safeLimit;
  const mode = requireSupabaseOrFallback('getAuditLogs');

  if (mode === 'supabase') {
    let query = supabase
      .from('admin_audit_logs')
      .select('*, admin_users(username)', { count: 'exact' })
      .order('created_at', { ascending: false });

    if (action) {
      query = query.ilike('action', action.trim());
    }
    if (adminId && UUID_REGEX.test(adminId)) {
      query = query.eq('admin_id', adminId);
    }

    const { data, error, count } = await query.range(offset, offset + safeLimit - 1);
    if (error) {
      console.error('[adminService.getAuditLogs] Supabase error:', error.message);
      throw new Error('Failed to fetch audit logs');
    }

    const total = count || 0;
    return {
      success: true,
      data: (data || []).map(formatAuditRow),
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit)
      }
    };
  }

  let logs = [...inMemoryAuditLogs];
  if (action) logs = logs.filter(l => l.action.toLowerCase() === action.toLowerCase());
  if (adminId) logs = logs.filter(l => l.admin_id === adminId);

  const total = logs.length;
  return {
    success: true,
    data: logs.slice(offset, offset + safeLimit),
    pagination: { total, page: safePage, limit: safeLimit, totalPages: Math.ceil(total / safeLimit) }
  };
}

// ==========================================
// BOOKING MANAGEMENT (BUG 3 FIX)
// ==========================================

export async function getBookings({ status, search, startDate, endDate, page = 1, limit = 15 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 15));
  const offset = (safePage - 1) * safeLimit;
  const mode = requireSupabaseOrFallback('getBookings');

  if (mode === 'supabase') {
    let query = supabase
      .from('bookings')
      .select('*, vehicles:vehicle_id(name, category), drivers:assigned_driver_id(full_name)', { count: 'exact' })
      .order('created_at', { ascending: false });

    if (status && status !== 'all') {
      query = query.eq('status', status.toLowerCase());
    }

    if (search) {
      const q = sanitizeSearchTerm(search);
      if (q) {
        query = query.or(
          `booking_reference.ilike.%${q}%,customer_name.ilike.%${q}%,customer_email.ilike.%${q}%,customer_phone.ilike.%${q}%,pickup_address.ilike.%${q}%,dropoff_address.ilike.%${q}%`
        );
      }
    }

    if (startDate) query = query.gte('pickup_date', startDate);
    if (endDate) query = query.lte('pickup_date', endDate);

    const { data, error, count } = await query.range(offset, offset + safeLimit - 1);
    if (error) {
      console.error('[adminService.getBookings] Supabase error:', error.message);
      throw new Error('Failed to fetch bookings');
    }

    const total = count || 0;
    return {
      success: true,
      data: (data || []).map(formatBookingRow),
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit)
      }
    };
  }

  let list = [...inMemoryBookings];
  if (status && status !== 'all') list = list.filter(b => b.status.toLowerCase() === status.toLowerCase());
  if (search) {
    const q = search.trim().toLowerCase();
    list = list.filter(b =>
      b.booking_reference.toLowerCase().includes(q) ||
      b.customer_name.toLowerCase().includes(q) ||
      b.customer_email.toLowerCase().includes(q) ||
      b.customer_phone.includes(q) ||
      (b.pickup_address && b.pickup_address.toLowerCase().includes(q)) ||
      (b.dropoff_address && b.dropoff_address.toLowerCase().includes(q))
    );
  }
  if (startDate) list = list.filter(b => b.pickup_date >= startDate);
  if (endDate) list = list.filter(b => b.pickup_date <= endDate);
  list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const total = list.length;
  return {
    success: true,
    data: list.slice(offset, offset + safeLimit),
    pagination: { total, page: safePage, limit: safeLimit, totalPages: Math.ceil(total / safeLimit) }
  };
}

export async function getBookingById(id) {
  if (!id) return null;
  const mode = requireSupabaseOrFallback('getBookingById');

  if (mode === 'supabase') {
    const isUuid = UUID_REGEX.test(id);
    const { data: booking, error } = await supabase
      .from('bookings')
      .select('*, vehicles:vehicle_id(name, category), drivers:assigned_driver_id(full_name)')
      .eq(isUuid ? 'id' : 'booking_reference', isUuid ? id : String(id).toUpperCase())
      .maybeSingle();

    if (error) {
      console.error('[adminService.getBookingById] Supabase error:', error.message);
      throw new Error('Failed to fetch booking details');
    }
    if (!booking) return null;

    const { data: intervals, error: intervalErr } = await supabase
      .from('booking_driver_intervals')
      .select('*')
      .eq('booking_id', booking.id)
      .order('interval_start', { ascending: true });

    if (intervalErr) {
      console.error('[adminService.getBookingById] Intervals error:', intervalErr.message);
    }

    return {
      ...formatBookingRow(booking),
      dispatch_intervals: intervals || []
    };
  }

  const booking = inMemoryBookings.find(b => b.id === id || b.booking_reference === id);
  if (!booking) return null;
  return {
    ...booking,
    dispatch_intervals: inMemoryDispatchIntervals.filter(i => i.booking_id === booking.id)
  };
}

export async function updateBookingStatus({ bookingId, newStatus, reason = '', adminUser, ipAddress, userAgent }) {
  const validTransitions = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['driver_assigned', 'cancelled'],
    driver_assigned: ['completed', 'cancelled'],
    completed: [],
    cancelled: []
  };

  const mode = requireSupabaseOrFallback('updateBookingStatus');

  if (mode === 'supabase') {
    if (!bookingId || !UUID_REGEX.test(bookingId)) {
      return { success: false, status: 400, error: 'INVALID_BOOKING_ID', message: 'Booking ID must be a valid UUID' };
    }

    const { data: booking, error: fetchErr } = await supabase
      .from('bookings')
      .select('*')
      .eq('id', bookingId)
      .maybeSingle();

    if (fetchErr) {
      console.error('[adminService.updateBookingStatus] Fetch error:', fetchErr.message);
      return { success: false, status: 500, error: 'DB_ERROR', message: 'Failed to load booking' };
    }
    if (!booking) {
      return { success: false, status: 404, error: 'BOOKING_NOT_FOUND', message: 'Booking not found' };
    }

    const currentStatus = booking.status;
    const allowed = validTransitions[currentStatus] || [];
    if (!allowed.includes(newStatus)) {
      return {
        success: false,
        status: 400,
        error: 'INVALID_TRANSITION',
        message: `Cannot transition status from '${currentStatus}' to '${newStatus}'. Allowed: ${allowed.join(', ') || 'None'}`
      };
    }

    const nowIso = new Date().toISOString();
    const { data: updated, error: updateErr } = await supabase
      .from('bookings')
      .update({ status: newStatus, updated_at: nowIso })
      .eq('id', bookingId)
      .select('*, vehicles:vehicle_id(name, category), drivers:assigned_driver_id(full_name)')
      .single();

    if (updateErr) {
      console.error('[adminService.updateBookingStatus] Update error:', updateErr.message);
      return { success: false, status: 500, error: 'DB_ERROR', message: 'Failed to update booking status' };
    }

    // Release active dispatch intervals and assigned driver on complete/cancel
    if (newStatus === 'completed' || newStatus === 'cancelled') {
      const { error: intErr } = await supabase
        .from('booking_driver_intervals')
        .update({ status: newStatus, is_active: false, updated_at: nowIso })
        .eq('booking_id', booking.id)
        .eq('is_active', true);

      if (intErr) {
        console.error('[adminService.updateBookingStatus] Interval release error:', intErr.message);
      }

      if (booking.assigned_driver_id) {
        const { error: drvErr } = await supabase
          .from('drivers')
          .update({ status: 'available', updated_at: nowIso })
          .eq('id', booking.assigned_driver_id)
          .eq('status', 'assigned');

        if (drvErr) {
          console.error('[adminService.updateBookingStatus] Driver release error:', drvErr.message);
        }
      }
    }

    await logAdminAction({
      adminId: adminUser.id,
      adminUsername: adminUser.username,
      action: 'STATUS_CHANGE',
      targetType: 'BOOKING',
      targetId: booking.id,
      oldValues: { status: currentStatus },
      details: {
        booking_reference: booking.booking_reference,
        old_status: currentStatus,
        new_status: newStatus,
        reason
      },
      ipAddress,
      userAgent
    });

    return {
      success: true,
      data: formatBookingRow(updated),
      message: `Booking ${booking.booking_reference} status updated to ${newStatus}`
    };
  }

  // Dev-only offline fallback
  const booking = inMemoryBookings.find(b => b.id === bookingId);
  if (!booking) return { success: false, status: 404, error: 'BOOKING_NOT_FOUND', message: 'Booking not found' };
  const currentStatus = booking.status;
  const allowed = validTransitions[currentStatus] || [];
  if (!allowed.includes(newStatus)) {
    return {
      success: false,
      status: 400,
      error: 'INVALID_TRANSITION',
      message: `Cannot transition status from '${currentStatus}' to '${newStatus}'. Allowed: ${allowed.join(', ') || 'None'}`
    };
  }
  booking.status = newStatus;
  booking.updated_at = new Date().toISOString();
  if (newStatus === 'completed' || newStatus === 'cancelled') {
    inMemoryDispatchIntervals.forEach(interval => {
      if (interval.booking_id === booking.id && interval.status === 'scheduled') interval.status = newStatus;
    });
    if (booking.assigned_driver_id) {
      const driver = inMemoryDrivers.find(d => d.id === booking.assigned_driver_id);
      if (driver && driver.status === 'assigned') driver.status = 'available';
    }
  }
  await logAdminAction({
    adminId: adminUser.id,
    adminUsername: adminUser.username,
    action: 'STATUS_CHANGE',
    targetType: 'BOOKING',
    targetId: booking.id,
    oldValues: { status: currentStatus },
    details: { booking_reference: booking.booking_reference, old_status: currentStatus, new_status: newStatus, reason },
    ipAddress,
    userAgent
  });
  return { success: true, data: booking, message: `Booking ${booking.booking_reference} status updated to ${newStatus}` };
}

// ==========================================
// DRIVER MANAGEMENT (BUG 3 FIX)
// Remote drivers columns: id, full_name, email, phone, license_number,
//   assigned_vehicle_id, status, rating, created_at, updated_at
// NOTE: Remote table does NOT have is_active or notes columns.
// ==========================================

export async function getDrivers({ status, search } = {}) {
  const mode = requireSupabaseOrFallback('getDrivers');

  if (mode === 'supabase') {
    let query = supabase
      .from('drivers')
      .select('*')
      .order('created_at', { ascending: false });

    if (status && status !== 'all') {
      query = query.eq('status', status.toLowerCase());
    }

    if (search) {
      const q = sanitizeSearchTerm(search);
      if (q) {
        query = query.or(`full_name.ilike.%${q}%,license_number.ilike.%${q}%,phone.ilike.%${q}%`);
      }
    }

    const { data, error } = await query;
    if (error) {
      console.error('[adminService.getDrivers] Supabase error:', error.message);
      throw new Error('Failed to fetch drivers');
    }

    return { success: true, data: data || [] };
  }

  let list = [...inMemoryDrivers];
  if (status && status !== 'all') list = list.filter(d => d.status.toLowerCase() === status.toLowerCase());
  if (search) {
    const q = search.trim().toLowerCase();
    list = list.filter(d =>
      d.full_name.toLowerCase().includes(q) ||
      d.license_number.toLowerCase().includes(q) ||
      d.phone.includes(q)
    );
  }
  return { success: true, data: list };
}

export async function getDriverById(id) {
  if (!id) return null;
  const mode = requireSupabaseOrFallback('getDriverById');

  if (mode === 'supabase') {
    if (!UUID_REGEX.test(id)) return null;
    const { data: driver, error } = await supabase
      .from('drivers')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('[adminService.getDriverById] Supabase error:', error.message);
      throw new Error('Failed to fetch driver details');
    }
    if (!driver) return null;

    const { data: activeIntervals } = await supabase
      .from('booking_driver_intervals')
      .select('*')
      .eq('driver_id', driver.id)
      .eq('is_active', true)
      .eq('status', 'scheduled')
      .order('interval_start', { ascending: true });

    return { ...driver, active_intervals: activeIntervals || [] };
  }

  const driver = inMemoryDrivers.find(d => d.id === id);
  if (!driver) return null;
  return {
    ...driver,
    active_intervals: inMemoryDispatchIntervals.filter(i => i.driver_id === driver.id && i.status === 'scheduled')
  };
}

export async function updateDriverStatus({ driverId, status, adminUser, ipAddress, userAgent }) {
  const validStatuses = ['available', 'assigned', 'on_trip', 'off_duty'];
  if (!validStatuses.includes(status)) {
    return { success: false, status: 400, error: 'INVALID_STATUS', message: `Status must be one of: ${validStatuses.join(', ')}` };
  }

  const mode = requireSupabaseOrFallback('updateDriverStatus');

  if (mode === 'supabase') {
    if (!driverId || !UUID_REGEX.test(driverId)) {
      return { success: false, status: 400, error: 'INVALID_DRIVER_ID', message: 'Driver ID must be a valid UUID' };
    }

    const { data: existing, error: fetchErr } = await supabase
      .from('drivers')
      .select('*')
      .eq('id', driverId)
      .maybeSingle();

    if (fetchErr) {
      console.error('[adminService.updateDriverStatus] Fetch error:', fetchErr.message);
      return { success: false, status: 500, error: 'DB_ERROR', message: 'Failed to load driver' };
    }
    if (!existing) {
      return { success: false, status: 404, error: 'DRIVER_NOT_FOUND', message: 'Driver not found' };
    }

    const { data: updated, error: updateErr } = await supabase
      .from('drivers')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', driverId)
      .select('*')
      .single();

    if (updateErr) {
      console.error('[adminService.updateDriverStatus] Update error:', updateErr.message);
      return { success: false, status: 500, error: 'DB_ERROR', message: 'Failed to update driver status' };
    }

    await logAdminAction({
      adminId: adminUser.id,
      adminUsername: adminUser.username,
      action: 'DRIVER_STATUS_UPDATE',
      targetType: 'DRIVER',
      targetId: updated.id,
      oldValues: { status: existing.status },
      details: { driver_name: updated.full_name, old_status: existing.status, new_status: status },
      ipAddress,
      userAgent
    });

    return {
      success: true,
      data: updated,
      message: `Driver ${updated.full_name} status updated to ${status}`
    };
  }

  const driver = inMemoryDrivers.find(d => d.id === driverId);
  if (!driver) return { success: false, status: 404, error: 'DRIVER_NOT_FOUND', message: 'Driver not found' };
  const oldStatus = driver.status;
  driver.status = status;
  driver.updated_at = new Date().toISOString();
  await logAdminAction({
    adminId: adminUser.id,
    adminUsername: adminUser.username,
    action: 'DRIVER_STATUS_UPDATE',
    targetType: 'DRIVER',
    targetId: driver.id,
    oldValues: { status: oldStatus },
    details: { driver_name: driver.full_name, old_status: oldStatus, new_status: status },
    ipAddress,
    userAgent
  });
  return { success: true, data: driver, message: `Driver ${driver.full_name} status updated to ${status}` };
}

export async function createDriver({ fullName, licenseNumber, phone, email = null }, adminUser, ipAddress, userAgent) {
  if (!fullName || !licenseNumber || !phone) {
    return { success: false, status: 400, error: 'BAD_REQUEST', message: 'Full name, license number, and phone are required' };
  }

  const cleanLicense = licenseNumber.trim().toUpperCase();
  const mode = requireSupabaseOrFallback('createDriver');

  if (mode === 'supabase') {
    const insertPayload = {
      full_name: fullName.trim(),
      license_number: cleanLicense,
      phone: phone.trim(),
      status: 'available',
      ...(email ? { email: email.trim().toLowerCase() } : {})
    };

    const { data: newDriver, error } = await supabase
      .from('drivers')
      .insert([insertPayload])
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        return { success: false, status: 409, error: 'DUPLICATE_LICENSE', message: 'License number or email already registered' };
      }
      console.error('[adminService.createDriver] Supabase error:', error.code, error.message);
      return { success: false, status: 500, error: 'DB_ERROR', message: `Failed to create driver: ${error.message}` };
    }

    await logAdminAction({
      adminId: adminUser.id,
      adminUsername: adminUser.username,
      action: 'DRIVER_CREATED',
      targetType: 'DRIVER',
      targetId: newDriver.id,
      details: { driver_name: newDriver.full_name, license_number: newDriver.license_number },
      ipAddress,
      userAgent
    });

    return {
      success: true,
      data: newDriver,
      message: `Driver ${newDriver.full_name} created successfully`
    };
  }

  if (inMemoryDrivers.some(d => d.license_number.toLowerCase() === cleanLicense.toLowerCase())) {
    return { success: false, status: 409, error: 'DUPLICATE_LICENSE', message: 'License number already registered' };
  }
  const newDriver = {
    id: crypto.randomUUID(),
    full_name: fullName.trim(),
    license_number: cleanLicense,
    phone: phone.trim(),
    status: 'available',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  inMemoryDrivers.push(newDriver);
  await logAdminAction({
    adminId: adminUser.id,
    adminUsername: adminUser.username,
    action: 'DRIVER_CREATED',
    targetType: 'DRIVER',
    targetId: newDriver.id,
    details: { driver_name: newDriver.full_name, license_number: newDriver.license_number },
    ipAddress,
    userAgent
  });
  return { success: true, data: newDriver, message: `Driver ${newDriver.full_name} created successfully` };
}

// ==========================================
// DISPATCH ENGINE & CONFLICT VALIDATION
// ==========================================

/**
 * Local helper for half-open intervals [tStart, tEnd).
 * In Supabase mode, PostgreSQL GiST exclusion constraints (uq_no_driver_interval_overlap
 * and uq_no_vehicle_interval_overlap) are the authoritative atomic guard.
 */
export function checkIntervalConflict(driverId, newStartIso, newEndIso, excludeIntervalId = null) {
  const newStart = new Date(newStartIso).getTime();
  const newEnd = new Date(newEndIso).getTime();

  if (isNaN(newStart) || isNaN(newEnd) || newEnd <= newStart) {
    return { hasConflict: true, reason: 'Invalid start or end timestamps' };
  }

  const overlapping = inMemoryDispatchIntervals.find(interval => {
    if (interval.driver_id !== driverId) return false;
    if (excludeIntervalId && interval.id === excludeIntervalId) return false;
    if (interval.status === 'cancelled' || interval.status === 'completed') return false;
    const existStart = new Date(interval.interval_start).getTime();
    const existEnd = new Date(interval.interval_end).getTime();
    return existStart < newEnd && existEnd > newStart;
  });

  if (overlapping) {
    return {
      hasConflict: true,
      conflictingInterval: overlapping,
      reason: `Driver has an overlapping dispatch commitment from ${overlapping.interval_start} to ${overlapping.interval_end}`
    };
  }
  return { hasConflict: false };
}

function computeDispatchInterval(booking) {
  // Normalize time string (handles HH:MM and HH:MM:SS from Postgres TIME column)
  const timePart = String(booking.pickup_time || '').slice(0, 5);
  // ASSUMPTION: Bookings store local India time (Asia/Kolkata, +05:30)
  const pickupDateTime = new Date(`${booking.pickup_date}T${timePart}:00+05:30`);
  if (isNaN(pickupDateTime.getTime())) return null;

  const durationHours = Number(booking.duration_hours) || (booking.trip_type === 'hourly' ? 4 : 3);
  const intervalStart = new Date(pickupDateTime.getTime() - 30 * 60 * 1000).toISOString();
  const intervalEnd = new Date(pickupDateTime.getTime() + durationHours * 3600 * 1000 + 30 * 60 * 1000).toISOString();
  return { intervalStart, intervalEnd };
}

export async function assignDriverToBooking({ bookingId, driverId, vehicleId, adminUser, ipAddress, userAgent }) {
  const mode = requireSupabaseOrFallback('assignDriverToBooking');

  if (mode === 'supabase') {
    if (!bookingId || !UUID_REGEX.test(bookingId) || !driverId || !UUID_REGEX.test(driverId)) {
      return { success: false, status: 400, error: 'INVALID_ID', message: 'bookingId and driverId must be valid UUIDs' };
    }

    const { data: booking, error: bookingErr } = await supabase
      .from('bookings')
      .select('*')
      .eq('id', bookingId)
      .maybeSingle();

    if (bookingErr) {
      console.error('[adminService.assignDriverToBooking] Booking fetch error:', bookingErr.message);
      return { success: false, status: 500, error: 'DB_ERROR', message: 'Failed to load booking' };
    }
    if (!booking) {
      return { success: false, status: 404, error: 'BOOKING_NOT_FOUND', message: 'Booking not found' };
    }
    if (booking.status === 'completed' || booking.status === 'cancelled') {
      return {
        success: false,
        status: 400,
        error: 'INVALID_BOOKING_STATE',
        message: `Cannot assign driver to ${booking.status} booking.`
      };
    }

    const { data: driver, error: driverErr } = await supabase
      .from('drivers')
      .select('*')
      .eq('id', driverId)
      .maybeSingle();

    if (driverErr) {
      console.error('[adminService.assignDriverToBooking] Driver fetch error:', driverErr.message);
      return { success: false, status: 500, error: 'DB_ERROR', message: 'Failed to load driver' };
    }
    if (!driver) {
      return { success: false, status: 404, error: 'DRIVER_NOT_FOUND', message: 'Driver not found' };
    }
    if (driver.status === 'off_duty') {
      return {
        success: false,
        status: 400,
        error: 'DRIVER_UNAVAILABLE',
        message: `Driver ${driver.full_name} is currently off_duty and cannot be assigned.`
      };
    }

    const targetVehicleId = vehicleId || booking.vehicle_id;
    if (!targetVehicleId || !UUID_REGEX.test(targetVehicleId)) {
      return { success: false, status: 400, error: 'INVALID_VEHICLE_ID', message: 'A valid vehicleId is required' };
    }

    const { data: vehicle, error: vehicleErr } = await supabase
      .from('vehicles')
      .select('*')
      .eq('id', targetVehicleId)
      .maybeSingle();

    if (vehicleErr) {
      console.error('[adminService.assignDriverToBooking] Vehicle fetch error:', vehicleErr.message);
      return { success: false, status: 500, error: 'DB_ERROR', message: 'Failed to load vehicle' };
    }
    if (!vehicle || !vehicle.is_active) {
      return {
        success: false,
        status: 400,
        error: 'VEHICLE_UNAVAILABLE',
        message: 'Specified vehicle is inactive or not found'
      };
    }

    const bounds = computeDispatchInterval(booking);
    if (!bounds) {
      return { success: false, status: 400, error: 'INVALID_DATETIME', message: 'Booking pickup date/time is invalid' };
    }

    // Insert directly into booking_driver_intervals so PostgreSQL GiST exclusion enforces atomicity
    const intervalRow = {
      booking_id: booking.id,
      booking_reference: booking.booking_reference,
      driver_id: driver.id,
      vehicle_id: vehicle.id,
      leg_type: 'outbound',
      interval_start: bounds.intervalStart,
      interval_end: bounds.intervalEnd,
      status: 'scheduled',
      is_active: true
    };

    const { data: newInterval, error: insertErr } = await supabase
      .from('booking_driver_intervals')
      .insert([intervalRow])
      .select('*')
      .single();

    if (insertErr) {
      // 23P01 = PostgreSQL GiST exclusion_violation (overlapping driver or vehicle interval)
      if (insertErr.code === '23P01') {
        return {
          success: false,
          status: 409,
          error: 'DISPATCH_CONFLICT',
          message: 'Driver/Vehicle already booked for this time slot'
        };
      }
      // 23505 = unique_violation on (booking_id, leg_type)
      if (insertErr.code === '23505') {
        return {
          success: false,
          status: 409,
          error: 'DUPLICATE_ASSIGNMENT',
          message: 'A driver is already assigned for this booking leg.'
        };
      }
      console.error('[adminService.assignDriverToBooking] Interval insert error:', insertErr.code, insertErr.message);
      return {
        success: false,
        status: 500,
        error: 'DB_ERROR',
        message: `Failed to create dispatch interval: ${insertErr.message}`
      };
    }

    const nowIso = new Date().toISOString();
    const { data: updatedBooking, error: updBookErr } = await supabase
      .from('bookings')
      .update({
        assigned_driver_id: driver.id,
        vehicle_id: vehicle.id,
        status: 'driver_assigned',
        updated_at: nowIso
      })
      .eq('id', booking.id)
      .select('*, vehicles:vehicle_id(name, category), drivers:assigned_driver_id(full_name)')
      .single();

    if (updBookErr) {
      // Compensate: remove orphaned interval if booking update fails
      console.error('[adminService.assignDriverToBooking] Booking update failed, rolling back interval:', updBookErr.message);
      await supabase.from('booking_driver_intervals').delete().eq('id', newInterval.id);
      return { success: false, status: 500, error: 'DB_ERROR', message: 'Failed to update booking assignment' };
    }

    const { data: updatedDriver, error: updDrvErr } = await supabase
      .from('drivers')
      .update({ status: 'assigned', updated_at: nowIso })
      .eq('id', driver.id)
      .select('*')
      .single();

    if (updDrvErr) {
      console.error('[adminService.assignDriverToBooking] Driver status update warning:', updDrvErr.message);
    }

    await logAdminAction({
      adminId: adminUser.id,
      adminUsername: adminUser.username,
      action: 'DISPATCH_ASSIGN',
      targetType: 'BOOKING',
      targetId: booking.id,
      oldValues: { status: booking.status, assigned_driver_id: booking.assigned_driver_id },
      details: {
        booking_reference: booking.booking_reference,
        driver_id: driver.id,
        driver_name: driver.full_name,
        vehicle_id: vehicle.id,
        vehicle_name: vehicle.name,
        interval_start: bounds.intervalStart,
        interval_end: bounds.intervalEnd
      },
      ipAddress,
      userAgent
    });

    return {
      success: true,
      data: {
        booking: formatBookingRow(updatedBooking),
        interval: newInterval,
        driver: updatedDriver || driver
      },
      message: `Driver ${driver.full_name} successfully assigned to booking ${booking.booking_reference}`
    };
  }

  // Dev-only offline fallback
  const booking = inMemoryBookings.find(b => b.id === bookingId);
  if (!booking) return { success: false, status: 404, error: 'BOOKING_NOT_FOUND', message: 'Booking not found' };
  if (booking.status === 'completed' || booking.status === 'cancelled') {
    return { success: false, status: 400, error: 'INVALID_BOOKING_STATE', message: `Cannot assign driver to ${booking.status} booking.` };
  }
  const driver = inMemoryDrivers.find(d => d.id === driverId);
  if (!driver) return { success: false, status: 404, error: 'DRIVER_NOT_FOUND', message: 'Driver not found' };
  if (driver.status === 'off_duty') {
    return { success: false, status: 400, error: 'DRIVER_UNAVAILABLE', message: `Driver ${driver.full_name} is currently ${driver.status} and cannot be assigned.` };
  }
  const targetVehicleId = vehicleId || booking.vehicle_id;
  const vehicle = inMemoryVehicles.find(v => v.id === targetVehicleId);
  if (!vehicle || !vehicle.is_active) {
    return { success: false, status: 400, error: 'VEHICLE_UNAVAILABLE', message: 'Specified vehicle is inactive or not found' };
  }
  const bounds = computeDispatchInterval(booking);
  if (!bounds) return { success: false, status: 400, error: 'INVALID_DATETIME', message: 'Booking pickup date/time is invalid' };
  const conflictCheck = checkIntervalConflict(driver.id, bounds.intervalStart, bounds.intervalEnd);
  if (conflictCheck.hasConflict) {
    return { success: false, status: 409, error: 'DISPATCH_CONFLICT', message: 'Driver/Vehicle already booked for this time slot' };
  }
  const newInterval = {
    id: crypto.randomUUID(),
    booking_id: booking.id,
    booking_reference: booking.booking_reference,
    driver_id: driver.id,
    vehicle_id: vehicle.id,
    leg_type: 'outbound',
    interval_start: bounds.intervalStart,
    interval_end: bounds.intervalEnd,
    status: 'scheduled',
    is_active: true
  };
  inMemoryDispatchIntervals.push(newInterval);
  booking.assigned_driver_id = driver.id;
  booking.assigned_driver_name = driver.full_name;
  booking.vehicle_id = vehicle.id;
  booking.vehicle_name = vehicle.name;
  booking.status = 'driver_assigned';
  booking.updated_at = new Date().toISOString();
  driver.status = 'assigned';
  driver.updated_at = new Date().toISOString();
  await logAdminAction({
    adminId: adminUser.id,
    adminUsername: adminUser.username,
    action: 'DISPATCH_ASSIGN',
    targetType: 'BOOKING',
    targetId: booking.id,
    details: {
      booking_reference: booking.booking_reference,
      driver_id: driver.id,
      driver_name: driver.full_name,
      vehicle_id: vehicle.id,
      vehicle_name: vehicle.name,
      interval_start: bounds.intervalStart,
      interval_end: bounds.intervalEnd
    },
    ipAddress,
    userAgent
  });
  return {
    success: true,
    data: { booking, interval: newInterval, driver },
    message: `Driver ${driver.full_name} successfully assigned to booking ${booking.booking_reference}`
  };
}

// ==========================================
// FLEET / VEHICLE MANAGEMENT (BUG 3 FIX)
// ==========================================

export async function getVehicles({ category, status } = {}) {
  const mode = requireSupabaseOrFallback('getVehicles');

  if (mode === 'supabase') {
    let query = supabase
      .from('vehicles')
      .select('*')
      .order('created_at', { ascending: true });

    if (category && category !== 'all') {
      query = query.eq('category', category.toLowerCase());
    }
    if (status !== undefined && status !== 'all') {
      const isActive = status === 'active' || status === true || status === 'true';
      query = query.eq('is_active', isActive);
    }

    const { data, error } = await query;
    if (error) {
      console.error('[adminService.getVehicles] Supabase error:', error.message);
      throw new Error('Failed to fetch vehicles');
    }

    return { success: true, data: data || [] };
  }

  let list = [...inMemoryVehicles];
  if (category && category !== 'all') list = list.filter(v => v.category.toLowerCase() === category.toLowerCase());
  if (status !== undefined && status !== 'all') {
    const isActive = status === 'active' || status === true;
    list = list.filter(v => v.is_active === isActive);
  }
  return { success: true, data: list };
}

export async function updateVehicleStatus({ vehicleId, isActive, adminUser, ipAddress, userAgent }) {
  const mode = requireSupabaseOrFallback('updateVehicleStatus');

  if (mode === 'supabase') {
    if (!vehicleId || !UUID_REGEX.test(vehicleId)) {
      return { success: false, status: 400, error: 'INVALID_VEHICLE_ID', message: 'Vehicle ID must be a valid UUID' };
    }

    const { data: existing, error: fetchErr } = await supabase
      .from('vehicles')
      .select('*')
      .eq('id', vehicleId)
      .maybeSingle();

    if (fetchErr) {
      console.error('[adminService.updateVehicleStatus] Fetch error:', fetchErr.message);
      return { success: false, status: 500, error: 'DB_ERROR', message: 'Failed to load vehicle' };
    }
    if (!existing) {
      return { success: false, status: 404, error: 'VEHICLE_NOT_FOUND', message: 'Vehicle not found' };
    }

    const nextActive = Boolean(isActive);
    const { data: vehicle, error: updateErr } = await supabase
      .from('vehicles')
      .update({ is_active: nextActive, updated_at: new Date().toISOString() })
      .eq('id', vehicleId)
      .select('*')
      .single();

    if (updateErr) {
      console.error('[adminService.updateVehicleStatus] Update error:', updateErr.message);
      return { success: false, status: 500, error: 'DB_ERROR', message: 'Failed to update vehicle status' };
    }

    await logAdminAction({
      adminId: adminUser.id,
      adminUsername: adminUser.username,
      action: 'VEHICLE_STATUS_UPDATE',
      targetType: 'VEHICLE',
      targetId: vehicle.id,
      oldValues: { is_active: existing.is_active },
      details: { vehicle_name: vehicle.name, is_active: vehicle.is_active },
      ipAddress,
      userAgent
    });

    return {
      success: true,
      data: vehicle,
      message: `Vehicle ${vehicle.name} status updated to ${vehicle.is_active ? 'Active' : 'Inactive'}`
    };
  }

  const vehicle = inMemoryVehicles.find(v => v.id === vehicleId);
  if (!vehicle) return { success: false, status: 404, error: 'VEHICLE_NOT_FOUND', message: 'Vehicle not found' };
  vehicle.is_active = Boolean(isActive);
  vehicle.updated_at = new Date().toISOString();
  await logAdminAction({
    adminId: adminUser.id,
    adminUsername: adminUser.username,
    action: 'VEHICLE_STATUS_UPDATE',
    targetType: 'VEHICLE',
    targetId: vehicle.id,
    details: { vehicle_name: vehicle.name, is_active: vehicle.is_active },
    ipAddress,
    userAgent
  });
  return { success: true, data: vehicle, message: `Vehicle ${vehicle.name} status updated to ${vehicle.is_active ? 'Active' : 'Inactive'}` };
}

// ==========================================
// DASHBOARD METRICS & KPI ENGINE (BUG 3 FIX)
// ==========================================

export async function getDashboardStats() {
  const mode = requireSupabaseOrFallback('getDashboardStats');

  if (mode === 'supabase') {
    const [bookingsRes, driversRes, vehiclesRes, auditRes] = await Promise.all([
      supabase
        .from('bookings')
        .select('*, vehicles:vehicle_id(name, category), drivers:assigned_driver_id(full_name)')
        .order('created_at', { ascending: false }),
      supabase.from('drivers').select('id, status'),
      supabase.from('vehicles').select('id, is_active'),
      supabase
        .from('admin_audit_logs')
        .select('*, admin_users(username)')
        .order('created_at', { ascending: false })
        .limit(5)
    ]);

    if (bookingsRes.error) throw new Error(`Dashboard bookings query failed: ${bookingsRes.error.message}`);
    if (driversRes.error) throw new Error(`Dashboard drivers query failed: ${driversRes.error.message}`);
    if (vehiclesRes.error) throw new Error(`Dashboard vehicles query failed: ${vehiclesRes.error.message}`);

    const allBookings = (bookingsRes.data || []).map(formatBookingRow);
    const allDrivers = driversRes.data || [];
    const allVehicles = vehiclesRes.data || [];
    const recentAudit = (auditRes.data || []).map(formatAuditRow);

    const countBy = (status) => allBookings.filter(b => b.status === status).length;
    const totalRevenue = allBookings
      .filter(b => b.status === 'completed' || b.status === 'driver_assigned')
      .reduce((sum, b) => sum + (Number(b.total_fare) || 0), 0);
    const pendingRevenue = allBookings
      .filter(b => b.status === 'pending' || b.status === 'confirmed')
      .reduce((sum, b) => sum + (Number(b.total_fare) || 0), 0);

    return {
      success: true,
      data: {
        kpi: {
          totalBookings: allBookings.length,
          pendingBookings: countBy('pending'),
          confirmedBookings: countBy('confirmed'),
          assignedBookings: countBy('driver_assigned'),
          completedBookings: countBy('completed'),
          cancelledBookings: countBy('cancelled')
        },
        drivers: {
          total: allDrivers.length,
          available: allDrivers.filter(d => d.status === 'available').length,
          assigned: allDrivers.filter(d => d.status === 'assigned' || d.status === 'on_trip').length,
          offDuty: allDrivers.filter(d => d.status === 'off_duty').length
        },
        fleet: {
          total: allVehicles.length,
          active: allVehicles.filter(v => v.is_active).length,
          inactive: allVehicles.filter(v => !v.is_active).length
        },
        revenue: {
          totalINR: totalRevenue,
          pendingINR: pendingRevenue,
          currency: 'INR'
        },
        recentBookings: allBookings.slice(0, 5),
        recentAudit
      }
    };
  }

  const total = inMemoryBookings.length;
  const totalRevenue = inMemoryBookings
    .filter(b => b.status === 'completed' || b.status === 'driver_assigned')
    .reduce((sum, b) => sum + (Number(b.total_fare) || 0), 0);
  const pendingRevenue = inMemoryBookings
    .filter(b => b.status === 'pending' || b.status === 'confirmed')
    .reduce((sum, b) => sum + (Number(b.total_fare) || 0), 0);

  return {
    success: true,
    data: {
      kpi: {
        totalBookings: total,
        pendingBookings: inMemoryBookings.filter(b => b.status === 'pending').length,
        confirmedBookings: inMemoryBookings.filter(b => b.status === 'confirmed').length,
        assignedBookings: inMemoryBookings.filter(b => b.status === 'driver_assigned').length,
        completedBookings: inMemoryBookings.filter(b => b.status === 'completed').length,
        cancelledBookings: inMemoryBookings.filter(b => b.status === 'cancelled').length
      },
      drivers: {
        total: inMemoryDrivers.length,
        available: inMemoryDrivers.filter(d => d.status === 'available' && d.is_active).length,
        assigned: inMemoryDrivers.filter(d => d.status === 'assigned' || d.status === 'on_trip').length,
        offDuty: inMemoryDrivers.filter(d => d.status === 'off_duty').length
      },
      fleet: {
        total: inMemoryVehicles.length,
        active: inMemoryVehicles.filter(v => v.is_active).length,
        inactive: inMemoryVehicles.filter(v => !v.is_active).length
      },
      revenue: { totalINR: totalRevenue, pendingINR: pendingRevenue, currency: 'INR' },
      recentBookings: inMemoryBookings.slice(0, 5),
      recentAudit: inMemoryAuditLogs.slice(0, 5)
    }
  };
}
