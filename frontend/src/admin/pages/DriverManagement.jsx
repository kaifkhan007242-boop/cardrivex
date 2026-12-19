import React, { useState, useEffect, useCallback } from 'react';
import { useAdminApi } from '../hooks/useAdminApi';
import './DriverManagement.css';

export default function DriverManagement() {
  const { getDrivers, updateDriverStatus, createDriver } = useAdminApi();

  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Create driver modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newDriver, setNewDriver] = useState({
    fullName: '',
    licenseNumber: '',
    phone: '',
    notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const fetchRoster = useCallback(async () => {
    setLoading(true);
    const res = await getDrivers({ status: statusFilter, search: searchQuery });
    if (res.success && Array.isArray(res.data)) {
      setDrivers(res.data);
    }
    setLoading(false);
  }, [getDrivers, statusFilter, searchQuery]);

  useEffect(() => {
    fetchRoster();
  }, [fetchRoster]);

  const handleStatusChange = async (driverId, newStatus) => {
    setActionSuccess('');
    const res = await updateDriverStatus(driverId, newStatus);
    if (res.success && res.data) {
      setDrivers(prev => prev.map(d => d.id === driverId ? { ...d, status: newStatus } : d));
      setActionSuccess(`Status updated to ${newStatus}`);
      setTimeout(() => setActionSuccess(''), 3000);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!newDriver.fullName.trim() || !newDriver.licenseNumber.trim() || !newDriver.phone.trim()) {
      setFormError('Name, license number, and phone are mandatory.');
      return;
    }

    setIsSubmitting(true);
    const res = await createDriver(newDriver);
    setIsSubmitting(false);

    if (res.success) {
      setIsAddModalOpen(false);
      setNewDriver({ fullName: '', licenseNumber: '', phone: '', notes: '' });
      setActionSuccess(`Chauffeur ${res.data.full_name} registered successfully!`);
      fetchRoster();
      setTimeout(() => setActionSuccess(''), 3000);
    } else {
      setFormError(res.message || 'Failed to create driver record.');
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'available': return 'status-available';
      case 'assigned': return 'status-assigned';
      case 'on_trip': return 'status-ontrip';
      case 'off_duty':
      default: return 'status-offduty';
    }
  };

  return (
    <div className="driver-management-container">
      {/* 1. TOP BAR */}
      <div className="driver-controls-bar">
        <div className="search-wrap">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="admin-search-input"
            placeholder="Search chauffeurs by Name, DL, or Phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="driver-actions-right">
          <div className="driver-filter-pills">
            {['all', 'available', 'assigned', 'off_duty'].map(status => (
              <button
                key={status}
                type="button"
                className={`filter-pill-btn ${statusFilter === status ? 'active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status === 'all' ? 'All Roster' : status.replace('_', ' ').toUpperCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="add-driver-btn"
            onClick={() => setIsAddModalOpen(true)}
          >
            + Add Chauffeur
          </button>
        </div>
      </div>

      {actionSuccess && (
        <div className="driver-alert-success">
          ✅ {actionSuccess}
        </div>
      )}

      {/* 2. CHAUFFEUR ROSTER GRID */}
      {loading ? (
        <div className="roster-loading-state">
          <div className="spinner-large"></div>
          <p>Loading chauffeur credentials & status...</p>
        </div>
      ) : drivers.length === 0 ? (
        <div className="roster-empty-state">
          <span>👨‍✈️</span>
          <h3>No Chauffeurs Found</h3>
          <p>No active driver records match your criteria.</p>
        </div>
      ) : (
        <div className="drivers-cards-grid">
          {drivers.map(driver => (
            <div key={driver.id} className="driver-card">
              <div className="driver-card-header">
                <div className="driver-avatar-circle">
                  {driver.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div className="driver-meta">
                  <h3 className="driver-name">{driver.full_name}</h3>
                  <span className="driver-license font-mono">DL: {driver.license_number}</span>
                </div>
                <span className={`driver-status-badge ${getStatusClass(driver.status)}`}>
                  {driver.status.replace('_', ' ').toUpperCase()}
                </span>
              </div>

              <div className="driver-contact-row">
                <span className="contact-item font-mono">📞 {driver.phone}</span>
                <span className="contact-item">🛡️ Verified Commercial License</span>
              </div>

              {driver.notes && (
                <p className="driver-notes-box">
                  "{driver.notes}"
                </p>
              )}

              <div className="driver-card-footer">
                <span className="duty-label">Shift Status:</span>
                <div className="status-toggle-buttons">
                  <button
                    type="button"
                    className={`status-toggle-btn ${driver.status === 'available' ? 'active-avail' : ''}`}
                    onClick={() => handleStatusChange(driver.id, 'available')}
                    disabled={driver.status === 'available'}
                  >
                    Available
                  </button>
                  <button
                    type="button"
                    className={`status-toggle-btn ${driver.status === 'off_duty' ? 'active-off' : ''}`}
                    onClick={() => handleStatusChange(driver.id, 'off_duty')}
                    disabled={driver.status === 'off_duty'}
                  >
                    Off Duty
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. ADD CHAUFFEUR MODAL */}
      {isAddModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsAddModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Register New Chauffeur</h3>
              <button type="button" className="close-btn" onClick={() => setIsAddModalOpen(false)}>✕</button>
            </div>

            {formError && <div className="modal-error-banner">⚠️ {formError}</div>}

            <form onSubmit={handleCreateSubmit} className="driver-form">
              <div className="form-group">
                <label>Full Legal Name</label>
                <input
                  type="text"
                  className="admin-input"
                  placeholder="e.g. Ramesh Chandra"
                  value={newDriver.fullName}
                  onChange={e => setNewDriver({ ...newDriver, fullName: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Commercial Driver's License Number</label>
                <input
                  type="text"
                  className="admin-input font-mono"
                  placeholder="e.g. DL-04-2022-005678"
                  value={newDriver.licenseNumber}
                  onChange={e => setNewDriver({ ...newDriver, licenseNumber: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone Number (India / Intl)</label>
                <input
                  type="text"
                  className="admin-input font-mono"
                  placeholder="e.g. +91 98765 00000"
                  value={newDriver.phone}
                  onChange={e => setNewDriver({ ...newDriver, phone: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Special Qualifications & Chauffeur Notes</label>
                <textarea
                  className="admin-input textarea"
                  rows="3"
                  placeholder="e.g. VIP Protocol trained, fluent in English, airport specialist..."
                  value={newDriver.notes}
                  onChange={e => setNewDriver({ ...newDriver, notes: e.target.value })}
                />
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsAddModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Registering...' : 'Save Chauffeur Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

