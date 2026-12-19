import jwt from 'jsonwebtoken';
import { getAdminById, isTokenRevoked } from '../services/adminService.js';

const JWT_SECRET = process.env.ADMIN_JWT_SECRET || process.env.JWT_SECRET || 'CardriveX_Super_Secret_Admin_JWT_Key_2026_Minimum_32_Chars!';

const JWT_OPTIONS = {
  algorithms: ['HS256'],
  issuer: 'cardrivex-admin',
  audience: 'cardrivex-admin-portal'
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Standard Protected Admin Authentication Middleware
 * Enforces cryptographic signature, claims, authoritative status, and token denylist.
 */
export async function adminAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Missing or malformed Authorization header with Bearer token'
      });
    }

    const token = authHeader.split(' ')[1];

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET, JWT_OPTIONS);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'TOKEN_EXPIRED',
          message: 'Session token has expired'
        });
      }
      return res.status(401).json({
        success: false,
        error: 'INVALID_TOKEN',
        message: 'Cryptographic signature verification failed'
      });
    }

    const { sub: adminId, tver: tokenVersion, jti, exp, role } = decoded;
    if (!adminId || tokenVersion === undefined || !jti || !exp || !UUID_REGEX.test(adminId)) {
      return res.status(401).json({
        success: false,
        error: 'INVALID_CLAIMS',
        message: 'Token payload missing mandatory claims'
      });
    }

    // Check Denylist: verify token has not been explicitly revoked
    const revoked = await isTokenRevoked(jti);
    if (revoked) {
      return res.status(401).json({
        success: false,
        error: 'TOKEN_REVOKED',
        message: 'Token has been revoked upon logout'
      });
    }

    // Authoritative check: Admin existence, active status, lockout, and token_version
    const admin = await getAdminById(adminId);
    if (!admin) {
      return res.status(401).json({
        success: false,
        error: 'ADMIN_NOT_FOUND',
        message: 'Administrator account does not exist'
      });
    }

    if (admin.is_active === false) {
      return res.status(401).json({
        success: false,
        error: 'ADMIN_DEACTIVATED',
        message: 'Administrator account has been deactivated'
      });
    }

    if (admin.locked_until && new Date(admin.locked_until) > new Date()) {
      return res.status(401).json({
        success: false,
        error: 'ACCOUNT_LOCKED',
        message: 'Administrator account is temporarily locked'
      });
    }

    if (admin.token_version !== tokenVersion) {
      return res.status(401).json({
        success: false,
        error: 'TOKEN_VERSION_STALE',
        message: 'Session invalidated due to password rotation or administrative reset'
      });
    }

    req.admin = {
      id: admin.id,
      username: admin.username,
      displayName: admin.display_name,
      role: admin.role || role || 'admin',
      tokenVersion: admin.token_version,
      jti: jti,
      exp: exp,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.get('user-agent') || 'unknown'
    };

    return next();
  } catch (err) {
    console.error('[adminAuth] Middleware error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message: 'Unable to authorize administrative request'
    });
  }
}

/**
 * Dedicated Logout Authentication Middleware
 * Validates cryptographic signature and claims but BYPASSES denylist rejection to guarantee idempotency.
 */
export async function adminLogoutAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Missing or malformed Authorization header with Bearer token'
      });
    }

    const token = authHeader.split(' ')[1];

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET, JWT_OPTIONS);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'TOKEN_EXPIRED',
          message: 'Session token has expired'
        });
      }
      return res.status(401).json({
        success: false,
        error: 'INVALID_TOKEN',
        message: 'Cryptographic signature verification failed'
      });
    }

    const { sub: adminId, tver: tokenVersion, jti, exp } = decoded;
    if (!adminId || !jti || !exp || !UUID_REGEX.test(adminId)) {
      return res.status(401).json({
        success: false,
        error: 'INVALID_CLAIMS',
        message: 'Token payload missing mandatory claims'
      });
    }

    req.admin = {
      id: adminId,
      tokenVersion: tokenVersion,
      jti: jti,
      exp: exp,
      expiresAt: new Date(exp * 1000).toISOString(),
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.get('user-agent') || 'unknown'
    };

    return next();
  } catch (err) {
    console.error('[adminLogoutAuth] Middleware error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message: 'Unable to authorize logout request'
    });
  }
}

/**
 * Role-Based Access Control Guard
 */
export function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({ success: false, error: 'UNAUTHORIZED' });
    }
    if (allowedRoles.length > 0 && !allowedRoles.includes(req.admin.role)) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        message: 'Insufficient administrative privileges'
      });
    }
    return next();
  };
}

