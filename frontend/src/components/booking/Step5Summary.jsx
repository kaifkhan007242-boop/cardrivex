import React from 'react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import './Step5Summary.css';

const TRIP_TITLES = {
  one_way: 'One-Way Trip',
  round_trip: 'Round-Trip',
  hourly: 'Hourly Rental'
};

const CATEGORY_TITLES = {
  sedan: 'Standard Sedan (Toyota Camry Hybrid or equivalent)',
  executive: 'Business / Executive (Mercedes-Benz E-Class or equivalent)',
  luxury: 'Luxury First-Class (Mercedes-Benz S-Class or equivalent)',
  suv: 'Family SUV (Cadillac Escalade or equivalent)',
  van: 'Executive Van (Mercedes-Benz Sprinter or equivalent)'
};

const ADD_ON_NAMES = {
  child_seat: 'Child Safety Seat',
  meet_greet: 'Airport Meet & Greet',
  flight_tracking: 'Flight Schedule Tracking',
  extra_stop: 'En-Route Intermediate Stop'
};

export const Step5Summary = ({ bookingData, onPrev, onReset }) => {
  const { tripType, details, category, addOns } = bookingData;

  return (
    <div className="booking-step step-summary">
      <div className="step-intro">
        <h3 className="step-title">Booking Summary</h3>
        <p className="step-subtitle">Review your scheduled travel specifications.</p>
      </div>

      <div className="summary-cards-container">
        {/* Main Details Card */}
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

        {/* Vehicle & Addons Card */}
        <Card glass className="summary-card">
          <div className="summary-card-header">
            <h4 className="summary-section-heading">Selected Class & Services</h4>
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
                {addOns && addOns.length > 0 ? (
                  addOns.map((addonId) => (
                    <span key={addonId} className="summary-addon-chip">
                      ✓ {ADD_ON_NAMES[addonId] || addonId}
                    </span>
                  ))
                ) : (
                  <span className="text-muted">None selected</span>
                )}
              </div>
            </div>

            <div className="summary-pricing-notice">
              <span className="pricing-headline">Currency & Tariff Notice</span>
              <p className="pricing-subtext">
                Standard website currency is Indian Rupees (INR — ₹). Exact route-based rates and driver dispatch calculations will be confirmed upon reservation submission in subsequent phases.
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="step-actions">
        <button
          type="button"
          className="btn btn-secondary btn-md"
          onClick={onPrev}
        >
          &larr; Previous Step
        </button>

        <button
          type="button"
          className="btn btn-outline btn-md"
          onClick={onReset}
        >
          Reset Booking Wizard
        </button>
      </div>
    </div>
  );
};

export default Step5Summary;

