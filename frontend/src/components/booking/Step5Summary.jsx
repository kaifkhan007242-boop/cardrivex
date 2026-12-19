import React, { useState } from 'react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import './Step5Summary.css';

// ── Display maps ─────────────────────────────────────────────────────────────

const TRIP_TITLES = {
  one_way:    'One-Way Trip',
  round_trip: 'Round-Trip',
  hourly:     'Hourly Rental'
};

const CATEGORY_TITLES = {
  sedan:     'Standard Sedan (Toyota Camry Hybrid or equivalent)',
  executive: 'Business / Executive (Mercedes-Benz E-Class or equivalent)',
  luxury:    'Luxury First-Class (Mercedes-Benz S-Class or equivalent)',
  suv:       'Family SUV (Cadillac Escalade or equivalent)',
  van:       'Executive Van (Mercedes-Benz Sprinter or equivalent)'
};

const ADD_ON_NAMES = {
  child_seat:      'Child Safety Seat',
  meet_greet:      'Airport Meet & Greet',
  flight_tracking: 'Flight Schedule Add-on',
  extra_stop:      'En-Route Intermediate Stop'
};

// ── Validation helpers ────────────────────────────────────────────────────────

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s\-().]{7,20}$/;

const validate = (fields) => {
  const errs = {};
  if (!fields.customerName.trim() || fields.customerName.trim().length < 2) {
    errs.customerName = 'Full name is required (min. 2 characters).';
  }
  if (!EMAIL_REGEX.test(fields.customerEmail.trim())) {
    errs.customerEmail = 'A valid email address is required.';
  }
  if (!PHONE_REGEX.test(fields.customerPhone.trim())) {
    errs.customerPhone = 'A valid phone number is required (7–20 digits).';
  }
  return errs;
};

// ── Component ─────────────────────────────────────────────────────────────────

/**
 * Step5Summary
 *
 * Props:
 *   bookingData       {object}  — consolidated wizard state
 *   customerInfo      {object}  — { customerName, customerEmail, customerPhone, flightNumber, specialRequests }
 *   onCustomerChange  {fn}      — (field, value) => void
 *   onPrev            {fn}
 *   onReset           {fn}
 *   onSubmit          {fn}      — async submit handler from BookingWizard
 *   submitting        {bool}
 *   submitError       {string|null}
 */
export const Step5Summary = ({
  bookingData,
  customerInfo,
  onCustomerChange,
  onPrev,
  onReset,
  onSubmit,
  submitting,
  submitError
}) => {
  const { tripType, details, category, addOns } = bookingData;
  const [fieldErrors, setFieldErrors] = useState({});

  // ── Local submit handler with frontend validation ──────────────────────────
  const handleConfirm = () => {
    const errs = validate(customerInfo);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    onSubmit();
  };

  // ── Controlled input helper ────────────────────────────────────────────────
  const field = (name, placeholder, type = 'text', required = true) => (
    <div className="contact-field">
      <label className="contact-label" htmlFor={`contact-${name}`}>
        {placeholder}{required && <span className="required-star"> *</span>}
      </label>
      <input
        id={`contact-${name}`}
        type={type}
        className={`contact-input${fieldErrors[name] ? ' input-error' : ''}`}
        value={customerInfo[name] || ''}
        onChange={(e) => {
          onCustomerChange(name, e.target.value);
          if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
        }}
        placeholder={placeholder}
        disabled={submitting}
        autoComplete={type === 'email' ? 'email' : type === 'tel' ? 'tel' : 'off'}
      />
      {fieldErrors[name] && <span className="contact-error">{fieldErrors[name]}</span>}
    </div>
  );

  return (
    <div className="booking-step step-summary">
      <div className="step-intro">
        <h3 className="step-title">Booking Summary</h3>
        <p className="step-subtitle">Review your travel details and complete your contact information.</p>
      </div>

      <div className="summary-cards-container">
        {/* ── Journey Overview Card ─────────────────────────────────────── */}
        <Card glass className="summary-card">
          <div className="summary-card-header">
            <h4 className="summary-section-heading">Journey Overview</h4>
            <Badge variant="gold">{TRIP_TITLES[tripType] || 'Standard Transfer'}</Badge>
          </div>

          <div className="summary-details-list">
            <div className="summary-item">
              <span className="item-label">Pickup Location</span>
              <span className="item-value">{details.pickupLocation || 'Not specified'}</span>
            </div>

            {tripType !== 'hourly' && (
              <div className="summary-item">
                <span className="item-label">Drop-off Destination</span>
                <span className="item-value">{details.dropoffLocation || 'Not specified'}</span>
              </div>
            )}

            {tripType === 'hourly' && (
              <div className="summary-item">
                <span className="item-label">Rental Duration</span>
                <span className="item-value">{details.hours || '4'} Hours Chauffeur Service</span>
              </div>
            )}

            <div className="summary-item-split">
              <div className="summary-item">
                <span className="item-label">Pickup Schedule</span>
                <span className="item-value">{details.pickupDate || '—'} at {details.pickupTime || '—'}</span>
              </div>

              {tripType === 'round_trip' && (
                <div className="summary-item">
                  <span className="item-label">Return Schedule</span>
                  <span className="item-value">
                    {details.returnDate || '—'} {details.returnTime ? `at ${details.returnTime}` : ''}
                  </span>
                </div>
              )}
            </div>

            <div className="summary-item-split">
              <div className="summary-item">
                <span className="item-label">Passengers</span>
                <span className="item-value">{details.passengers || 1} Person(s)</span>
              </div>
              <div className="summary-item">
                <span className="item-label">Luggage Pieces</span>
                <span className="item-value">{details.luggage || 0} Bag(s)</span>
              </div>
            </div>
          </div>
        </Card>

        {/* ── Vehicle & Add-Ons Card ────────────────────────────────────── */}
        <Card glass className="summary-card">
          <div className="summary-card-header">
            <h4 className="summary-section-heading">Selected Class &amp; Services</h4>
            <Badge variant="default">INR (₹)</Badge>
          </div>

          <div className="summary-details-list">
            <div className="summary-item">
              <span className="item-label">Vehicle Category</span>
              <span className="item-value accent-text">
                {CATEGORY_TITLES[category] || category?.toUpperCase() || 'Not selected'}
              </span>
            </div>

            <div className="summary-item">
              <span className="item-label">Selected Add-Ons</span>
              <div className="item-value add-ons-tags">
                {Array.isArray(addOns) && addOns.length > 0 ? (
                  addOns.map((addon) => {
                    const id = typeof addon === 'string' ? addon : addon?.id || String(addon);
                    const name = ADD_ON_NAMES[id] || (typeof addon === 'object' && addon?.name ? addon.name : id);
                    return (
                      <span key={id} className="summary-addon-chip">
                        ✓ {name}
                      </span>
                    );
                  })
                ) : (
                  <span className="text-muted">None selected</span>
                )}
              </div>
            </div>

            <div className="summary-pricing-notice">
              <span className="pricing-headline">Currency &amp; Tariff Notice</span>
              <p className="pricing-subtext">
                Standard website currency is Indian Rupees (INR — ₹). Exact route-based rates and driver dispatch
                calculations will be confirmed upon reservation submission in subsequent phases.
              </p>
            </div>
          </div>
        </Card>

        {/* ── Contact Information Card ──────────────────────────────────── */}
        <Card glass className="summary-card contact-card">
          <div className="summary-card-header">
            <h4 className="summary-section-heading">Contact Information</h4>
            <Badge variant="gold">Required</Badge>
          </div>

          <div className="contact-fields-grid">
            {field('customerName',  'Full Name')}
            {field('customerEmail', 'Email Address', 'email')}
            {field('customerPhone', 'Phone Number',  'tel')}
            {field('flightNumber',  'Flight Number (optional)', 'text', false)}

            <div className="contact-field contact-field--full">
              <label className="contact-label" htmlFor="contact-specialRequests">
                Special Requests <span className="optional-tag">(optional)</span>
              </label>
              <textarea
                id="contact-specialRequests"
                className="contact-input contact-textarea"
                rows={3}
                value={customerInfo.specialRequests || ''}
                onChange={(e) => onCustomerChange('specialRequests', e.target.value)}
                placeholder="Any special requirements, accessibility needs, or notes…"
                disabled={submitting}
              />
            </div>
          </div>

          {/* Server-side error banner */}
          {submitError && (
            <div className="submit-error-banner" role="alert">
              <span>⚠ {submitError}</span>
            </div>
          )}
        </Card>
      </div>

      {/* ── Action Buttons ────────────────────────────────────────────────── */}
      <div className="step-actions">
        <button
          type="button"
          className="btn btn-secondary btn-md"
          onClick={onPrev}
          disabled={submitting}
        >
          &larr; Previous Step
        </button>

        <button
          type="button"
          className="btn btn-outline btn-md"
          onClick={onReset}
          disabled={submitting}
        >
          Reset Booking Wizard
        </button>

        <button
          type="button"
          className="btn btn-primary btn-md confirm-btn"
          onClick={handleConfirm}
          disabled={submitting}
          aria-busy={submitting}
        >
          {submitting ? (
            <><span className="btn-spinner" aria-hidden="true" /> Submitting…</>
          ) : (
            'Confirm Reservation →'
          )}
        </button>
      </div>
    </div>
  );
};

export default Step5Summary;
