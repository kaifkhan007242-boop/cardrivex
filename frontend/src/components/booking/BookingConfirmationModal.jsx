import React from 'react';
import './BookingConfirmationModal.css';

// ── Display maps ─────────────────────────────────────────────────────────────

const TRIP_TITLES = {
  one_way:    'One-Way Transfer',
  round_trip: 'Round-Trip',
  hourly:     'Hourly Rental'
};

const CATEGORY_TITLES = {
  sedan:     'Standard Sedan',
  executive: 'Business / Executive',
  luxury:    'Luxury First-Class',
  suv:       'Family SUV',
  van:       'Executive Van'
};

const ADD_ON_NAMES = {
  child_seat:      'Child Safety Seat',
  meet_greet:      'Airport Meet & Greet',
  flight_tracking: 'Flight Schedule Add-on',
  extra_stop:      'En-Route Intermediate Stop'
};

// ── Helper ────────────────────────────────────────────────────────────────────

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

// ── Component ─────────────────────────────────────────────────────────────────

/**
 * BookingConfirmationModal
 *
 * Props:
 *   bookingResult  {object}  — response.data from POST /api/bookings
 *   onClose        {fn}      — called when user clicks "New Booking" or the close button
 */
const BookingConfirmationModal = ({ bookingResult, onClose }) => {
  if (!bookingResult) return null;

  const {
    bookingReference,
    customerName,
    pickupAddress,
    dropoffAddress,
    pickupDate,
    pickupTime,
    tripType,
    returnDate,
    returnTime,
    durationHours,
    passengerCount,
    luggageCount,
    category,
    vehicleName,
    selectedAddOns = [],
    status = 'pending',
    fareNotice
  } = bookingResult;

  return (
    <div className="confirmation-overlay" role="dialog" aria-modal="true" aria-labelledby="conf-title">
      <div className="confirmation-modal">

        {/* ── Header ─────────────────────────────────────────── */}
        <div className="confirmation-header">
          <div className="confirmation-icon" aria-hidden="true">✓</div>
          <h2 className="confirmation-title" id="conf-title">Reservation Submitted</h2>
          <p className="confirmation-subtitle">
            Your booking request has been received. We will contact you to confirm the details.
          </p>
        </div>

        {/* ── Reference ──────────────────────────────────────── */}
        <div className="reference-block">
          <span className="reference-label">Booking Reference</span>
          <span className="reference-value">{bookingReference}</span>
        </div>

        {/* ── Journey Details ─────────────────────────────────── */}
        <div className="confirmation-grid">
          <div className="confirmation-section">
            <p className="confirmation-section-heading">Journey Overview</p>

            <div className="confirmation-row">
              <span className="conf-label">Trip Type</span>
              <span className="conf-value">{TRIP_TITLES[tripType] || tripType}</span>
            </div>

            <div className="confirmation-row">
              <span className="conf-label">Passenger Name</span>
              <span className="conf-value">{customerName}</span>
            </div>

            <div className="confirmation-row">
              <span className="conf-label">Pickup</span>
              <span className="conf-value">{pickupAddress || '—'}</span>
            </div>

            {tripType !== 'hourly' && dropoffAddress && (
              <div className="confirmation-row">
                <span className="conf-label">Drop-off</span>
                <span className="conf-value">{dropoffAddress}</span>
              </div>
            )}

            <div className="confirmation-row">
              <span className="conf-label">Date & Time</span>
              <span className="conf-value">{formatDate(pickupDate)} at {pickupTime || '—'}</span>
            </div>

            {tripType === 'round_trip' && returnDate && (
              <div className="confirmation-row">
                <span className="conf-label">Return Schedule</span>
                <span className="conf-value">{formatDate(returnDate)} {returnTime ? `at ${returnTime}` : ''}</span>
              </div>
            )}

            {tripType === 'hourly' && durationHours && (
              <div className="confirmation-row">
                <span className="conf-label">Duration</span>
                <span className="conf-value">{durationHours} Hours Chauffeur Service</span>
              </div>
            )}

            <div className="confirmation-row">
              <span className="conf-label">Party Size</span>
              <span className="conf-value">{passengerCount || 1} Passenger(s), {luggageCount || 0} Bag(s)</span>
            </div>
          </div>

          {/* ── Vehicle & Add-Ons ──────────────────────────────── */}
          <div className="confirmation-section">
            <p className="confirmation-section-heading">Selected Class & Services</p>

            <div className="confirmation-row">
              <span className="conf-label">Vehicle Class</span>
              <span className="conf-value accent">
                {CATEGORY_TITLES[category] || category}
                {vehicleName ? ` — ${vehicleName}` : ''}
              </span>
            </div>

            <div className="confirmation-row">
              <span className="conf-label">Currency</span>
              <span className="conf-value">INR (₹)</span>
            </div>

            <div className="confirmation-row">
              <span className="conf-label">Status</span>
              <span className="conf-value">
                <span className={`status-badge ${status}`}>{status}</span>
              </span>
            </div>

            {selectedAddOns.length > 0 && (
              <div className="confirmation-row">
                <span className="conf-label">Add-Ons</span>
                <div className="conf-addon-chips">
                  {selectedAddOns.map((id) => (
                    <span key={id} className="conf-addon-chip">
                      {ADD_ON_NAMES[id] || id}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Fare Notice ─────────────────────────────────────── */}
        <div className="confirmation-fare-notice">
          <strong>Fare Notice:</strong>{' '}
          {fareNotice || 'Final fare will be confirmed upon reservation review. All pricing in Indian Rupees (INR — ₹).'}
        </div>

        {/* ── Actions ─────────────────────────────────────────── */}
        <div className="confirmation-actions">
          <button
            type="button"
            className="btn btn-primary btn-md"
            onClick={onClose}
          >
            New Booking
          </button>
          <button
            type="button"
            className="btn btn-outline btn-md"
            onClick={() => window.print()}
          >
            Print / Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingConfirmationModal;

