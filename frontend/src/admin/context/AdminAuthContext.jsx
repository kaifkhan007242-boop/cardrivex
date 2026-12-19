import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AdminAuthContext = createContext(null);

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'cardrivex_admin_token';
const ADMIN_KEY = 'cardrivex_admin_user';

export function AdminAuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);
  const [admin, setAdmin] = useState(() => {
    const saved = localStorage.getItem(ADMIN_KEY);
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState(true);

  // Validate existing token with /api/admin/me on startup
  const verifySession = useCallback(async (jwtToken) => {
    if (!jwtToken) {
      setAdmin(null);
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/admin/me`, {
        headers: {
          Authorization: `Bearer ${jwtToken}`
        }
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && json.admin) {
          setAdmin(json.admin);
          localStorage.setItem(ADMIN_KEY, JSON.stringify(json.admin));
          setIsLoading(false);
          return;
        }
      }

      // If token invalid, expired, or revoked
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(ADMIN_KEY);
      setToken(null);
      setAdmin(null);
    } catch (err) {
      console.warn('[AdminAuth] Server unreachable or verification failed:', err.message);
      // Keep cached user if offline for resilient UI
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    verifySession(token);
  }, [token, verifySession]);

  const login = async (username, password) => {
    try {
      const res = await fetch(`${API_BASE}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        return {
          success: false,
          error: data.error || 'LOGIN_FAILED',
          message: data.message || 'Invalid username or password'
        };
      }

      const receivedToken = data.token;
      const receivedAdmin = data.admin;

      localStorage.setItem(TOKEN_KEY, receivedToken);
      localStorage.setItem(ADMIN_KEY, JSON.stringify(receivedAdmin));
      setToken(receivedToken);
      setAdmin(receivedAdmin);

      return { success: true, admin: receivedAdmin };
    } catch (err) {
      console.error('[AdminAuth] Login error:', err);
      return {
        success: false,
        error: 'NETWORK_ERROR',
        message: 'Could not connect to authentication server'
      };
    }
  };

  const logout = async () => {
    if (token) {
      try {
        await fetch(`${API_BASE}/admin/logout`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
      } catch (err) {
        console.warn('[AdminAuth] Logout request error (local cleanup proceeding):', err.message);
      }
    }

    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ADMIN_KEY);
    setToken(null);
    setAdmin(null);
  };

  const changePassword = async (currentPassword, newPassword) => {
    if (!token) return { success: false, message: 'Not authenticated' };

    try {
      const res = await fetch(`${API_BASE}/admin/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ currentPassword, newPassword })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        return {
          success: false,
          error: data.error || 'PASSWORD_CHANGE_FAILED',
          message: data.message || 'Unable to update password'
        };
      }

      // Force re-login after password change
      await logout();
      return { success: true, message: data.message };
    } catch (err) {
      console.error('[AdminAuth] changePassword error:', err);
      return { success: false, message: 'Network error changing password' };
    }
  };

  return (
    <AdminAuthContext.Provider
      value={{
        token,
        admin,
        isAuthenticated: Boolean(token && admin),
        isLoading,
        login,
        logout,
        changePassword,
        refreshSession: () => verifySession(token)
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}
