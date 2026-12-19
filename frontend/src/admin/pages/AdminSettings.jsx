import React, { useState } from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';
import './AdminSettings.css';

export default function AdminSettings() {
  const { admin, changePassword } = useAdminAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setStatusMessage({ type: 'error', text: 'All fields are required.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatusMessage({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }

    if (newPassword.length < 10) {
      setStatusMessage({ type: 'error', text: 'New password must be at least 10 characters (maximum 72 bytes).' });
      return;
    }

    setIsSubmitting(true);
    const res = await changePassword(currentPassword, newPassword);
    setIsSubmitting(false);

    if (res.success) {
      setStatusMessage({
        type: 'success',
        text: 'Password successfully rotated. You will now be redirected to log in with your new credentials.'
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      setStatusMessage({ type: 'error', text: res.message || 'Failed to rotate password.' });
    }
  };

  return (
    <div className="admin-settings-container">
      <div className="settings-card">
        <div className="settings-header">
          <div className="settings-icon">🛡️</div>
          <div>
            <h2 className="settings-title">Administrator Security & Credentials</h2>
            <p className="settings-desc">
              Manage your administrator credentials. Rotating your password atomically increments your session token version and invalidates all active sessions.
            </p>
          </div>
        </div>

        <div className="account-details-box">
          <div className="account-detail-row">
            <span className="detail-label">Administrator ID</span>
            <span className="detail-val font-mono">{admin?.id}</span>
          </div>
          <div className="account-detail-row">
            <span className="detail-label">Username</span>
            <span className="detail-val">{admin?.username}</span>
          </div>
          <div className="account-detail-row">
            <span className="detail-label">Assigned Role</span>
            <span className="detail-val role-badge">{(admin?.role || 'admin').toUpperCase()}</span>
          </div>
          <div className="account-detail-row">
            <span className="detail-label">Current Token Version</span>
            <span className="detail-val font-mono">v{admin?.tokenVersion || 1}</span>
          </div>
        </div>

        {statusMessage && (
          <div className={`settings-alert ${statusMessage.type === 'error' ? 'alert-error' : 'alert-success'}`}>
            <span>{statusMessage.type === 'error' ? '⚠️' : '✅'}</span>
            <span>{statusMessage.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="password-form">
          <h3 className="form-subtitle">Rotate Password</h3>

          <div className="form-group">
            <label>Current Password</label>
            <input
              type="password"
              className="admin-input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              required
            />
          </div>

          <div className="form-group">
            <label>New Password (10 – 72 Characters)</label>
            <input
              type="password"
              className="admin-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new strong password"
              required
            />
          </div>

          <div className="form-group">
            <label>Confirm New Password</label>
            <input
              type="password"
              className="admin-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-type new password"
              required
            />
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="save-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Rotating Credentials...' : 'Rotate Password & Invalidate Sessions'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

