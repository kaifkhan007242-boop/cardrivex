import React, { useState, useEffect } from 'react';
import { useAdminApi } from '../hooks/useAdminApi';
import './DispatchModal.css';

export default function DispatchModal({ booking, onClose, onSuccess }) {
  const { getDrivers, getVehicles, assignDriver } = useAdminApi();

  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState(booking?.vehicle_id || '');
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    async function loadOptions() {
      setLoading(true);
      const [driverRes, vehicleRes] = await Promise.all([
        getDrivers({ status: 'available' }),
        getVehicles({ status: 'active' })
      ]);

      if (driverRes.success && Array.isArray(driverRes.data)) {
        setDrivers(driverRes.data);
        if (driverRes.data.length > 0) {
          setSelectedDriverId(driverRes.data[0].id);
        }
      }

      if (vehicleRes.success && Array.isArray(vehicleRes.data)) {
        setVehicles(vehicleRes.data);
      }

      setLoading(false);
    }

    loadOptions();
  }, [getDrivers, getVehicles]);

  const handleDispatch = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!selectedDriverId) {
      setErrorMessage('Please choose an available chauffeur.');
      return;
    }

    setIsSubmitting(true);
    const res = await assignDriver(booking.id, selectedDriverId, selectedVehicleId);
    setIsSubmitting(false);

    if (res.success) {
      if (onSuccess) onSuccess(res.data);
      onClose();
    } else {
      setErrorMessage(res.message || 'Dispatch assignment conflict or database error.');
    }
  };

  return (
    <div className="dispatch-modal-backdrop" onClick={onClose}>
      <div className="dispatch-modal-card" onClick={e => e.stopPropagation()}>
        <div className="dispatch-modal-header">
          <div className="dispatch-crest-badge">🚘</div>
          <div>
            <h3 className="dispatch-modal-title">Deterministic Dispatch Engine</h3>
            <p className="dispatch-modal-sub">
              Assign dedicated chauffeur and luxury vehicle with strict half-open interval conflict validation.
            </p>
          </div>
          <button type="button" className="close-btn" onClick={onClose}>✕</button>
        </div>

        {/* BOOKING SUMMARY TILE */}
        <div className="dispatch-booking-summary">
          <div className="summary-row">
            <span className="summary-ref font-mono text-gold">{booking?.booking_reference}</span>
            <span className="summary-date font-mono">📅 {booking?.pickup_date} at {booking?.pickup_time}</span>
          </div>
          <div className="summary-route">
            <span><strong>Pickup:</strong> {booking?.pickup_address}</span>
            <span><strong>Destination:</strong> {booking?.dropoff_address || 'As Directed'}</span>
          </div>
          <div className="summary-category-pill">
            Target Class: <strong>{booking?.category?.toUpperCase() || 'EXECUTIVE'}</strong>
          </div>
        </div>

        {errorMessage && (
          <div className="dispatch-error-banner">
            <span className="error-icon">⚠️</span>
            <span className="error-text">{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleDispatch} className="dispatch-form">
          {loading ? (
            <div className="dispatch-loading">Loading available roster...</div>
          ) : (
            <>
              {/* CHAUFFEUR SELECTION */}
              <div className="form-group">
                <label>Select Available Chauffeur (Verified Standby)</label>
                {drivers.length === 0 ? (
                  <div className="no-drivers-warning">
                    ⚠️ No chauffeurs are currently in 'Available' state. Please mark a driver available in Chauffeur Roster.
                  </div>
                ) : (
                  <select
                    className="admin-select"
                    value={selectedDriverId}
                    onChange={e => setSelectedDriverId(e.target.value)}
                    required
                  >
                    {drivers.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.full_name} — DL: {d.license_number} ({d.phone})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* VEHICLE SELECTION */}
              <div className="form-group">
                <label>Assigned Vehicle (Certified Active Fleet)</label>
                <select
                  className="admin-select"
                  value={selectedVehicleId}
                  onChange={e => setSelectedVehicleId(e.target.value)}
                  required
                >
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>
                      {v.name} [{v.category.toUpperCase()}] — Max {v.passenger_capacity} Pax
                    </option>
                  ))}
                </select>
              </div>

              <div className="conflict-rule-note">
                <span>🛡️ Engine enforces non-overlapping intervals: <code>Start &lt; New.End AND End &gt; New.Start</code></span>
              </div>
            </>
          )}

          <div className="dispatch-modal-actions">
            <button
              type="button"
              className="btn-cancel"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-confirm-dispatch"
              disabled={isSubmitting || drivers.length === 0}
            >
              {isSubmitting ? 'Validating Conflicts...' : 'Confirm Dispatch & Lock Interval'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

