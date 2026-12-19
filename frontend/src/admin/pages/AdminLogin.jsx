import React, { useState } from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';
import './AdminLogin.css';

export default function AdminLogin({ onBackToHome }) {
  const { login } = useAdminAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrorMessage('Please enter both username and password.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    const res = await login(username.trim(), password);
    setIsSubmitting(false);

    if (!res.success) {
      setErrorMessage(res.message || 'Authentication failed. Please verify credentials.');
    }
  };

  return (
    <div className="admin-login-wrapper">
      <div className="admin-login-bg-glow"></div>
      
      <div className="admin-login-card">
        <div className="admin-login-header">
          <div className="admin-logo-badge">
            <span className="admin-crest-symbol">✦</span>
            <span className="admin-logo-text">CARDRIVEX</span>
          </div>
          <h2 className="admin-login-title">Operations Command Portal</h2>
          <p className="admin-login-subtitle">
            Secure administrative access for fleet dispatch, chauffeur roster, and reservation management.
          </p>
        </div>

        {errorMessage && (
          <div className="admin-alert-banner">
            <span className="alert-icon">⚠️</span>
            <span className="alert-text">{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="admin-login-form">
          <div className="admin-field-group">
            <label className="admin-field-label">Administrator ID / Username</label>
            <div className="admin-input-wrap">
              <span className="input-prefix-icon">👤</span>
              <input
                type="text"
                className="admin-input"
                placeholder="e.g. admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isSubmitting}
                autoFocus
                required
              />
            </div>
          </div>

          <div className="admin-field-group">
            <label className="admin-field-label">Security Key / Password</label>
            <div className="admin-input-wrap">
              <span className="input-prefix-icon">🔒</span>
              <input
                type={showPassword ? 'text' : 'password'}
                className="admin-input"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isSubmitting}
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex="-1"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div className="admin-security-note">
            <span>🛡️ Protected by 15-min lockout policy & token denylist</span>
          </div>

          <button
            type="submit"
            className="admin-submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <span className="btn-spinner-wrap">
                <span className="spinner"></span> Authenticating...
              </span>
            ) : (
              'Authenticate & Access Portal'
            )}
          </button>
        </form>

        <div className="admin-login-footer">
          <button
            type="button"
            className="back-to-site-btn"
            onClick={onBackToHome}
          >
            ← Return to CardriveX Passenger Site
          </button>
        </div>
      </div>
    </div>
  );
}

