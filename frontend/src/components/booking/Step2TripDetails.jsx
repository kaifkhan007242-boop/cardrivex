import React, { useState } from 'react';
import './Step2TripDetails.css';

export const Step2TripDetails = ({ tripType, data, onChange, onNext, onPrev }) => {
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};

    if (!data.pickupLocation?.trim()) {
      newErrors.pickupLocation = 'Pickup location is required';
    }

    if (tripType !== 'hourly' && !data.dropoffLocation?.trim()) {
      newErrors.dropoffLocation = 'Drop-off location is required';
    }

    if (!data.pickupDate) {
      newErrors.pickupDate = 'Pickup date is required';
    }

    if (!data.pickupTime) {
      newErrors.pickupTime = 'Pickup time is required';
    }

    if (tripType === 'round_trip' && !data.returnDate) {
      newErrors.returnDate = 'Return date is required for round-trip';
    }

    if (tripType === 'hourly' && (!data.hours || Number(data.hours) < 1)) {
      newErrors.hours = 'Minimum 1 hour required';
    }

    if (!data.passengers || Number(data.passengers) < 1) {
      newErrors.passengers = 'At least 1 passenger is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleContinue = (e) => {
    e.preventDefault();
    if (validate()) {
      onNext();
    }
  };

  return (
    <div className="booking-step step-trip-details">
      <div className="step-intro">
        <h3 className="step-title">Trip & Schedule Details</h3>
        <p className="step-subtitle">Provide your route coordinates and passenger requirements.</p>
      </div>

      <form onSubmit={handleContinue} className="details-form">
        <div className="form-grid">
          {/* Pickup Address */}
          <div className="form-field full-width">
            <label className="field-label">Pickup Location *</label>
            <input
              type="text"
              className={`input-control ${errors.pickupLocation ? 'input-error' : ''}`}
              placeholder="e.g. Terminal 2, Chhatrapati Shivaji Maharaj Airport or Hotel Address"
              value={data.pickupLocation || ''}
              onChange={(e) => onChange('pickupLocation', e.target.value)}
            />
            {errors.pickupLocation && <span className="field-error">{errors.pickupLocation}</span>}
          </div>

          {/* Drop-off Address (Conditional for point-to-point) */}
          {tripType !== 'hourly' && (
            <div className="form-field full-width">
              <label className="field-label">Drop-off Location *</label>
              <input
                type="text"
                className={`input-control ${errors.dropoffLocation ? 'input-error' : ''}`}
                placeholder="e.g. Bandra Kurla Complex or Destination Address"
                value={data.dropoffLocation || ''}
                onChange={(e) => onChange('dropoffLocation', e.target.value)}
              />
              {errors.dropoffLocation && <span className="field-error">{errors.dropoffLocation}</span>}
            </div>
          )}

          {/* Hourly Duration Option */}
          {tripType === 'hourly' && (
            <div className="form-field">
              <label className="field-label">Required Rental Hours *</label>
              <select
                className={`input-control ${errors.hours ? 'input-error' : ''}`}
                value={data.hours || '4'}
                onChange={(e) => onChange('hours', e.target.value)}
              >
                {[2, 3, 4, 6, 8, 10, 12].map((h) => (
                  <option key={h} value={h}>{h} Hours Chauffeur Service</option>
                ))}
              </select>
              {errors.hours && <span className="field-error">{errors.hours}</span>}
            </div>
          )}

          {/* Pickup Date */}
          <div className="form-field">
            <label className="field-label">Pickup Date *</label>
            <input
              type="date"
              className={`input-control ${errors.pickupDate ? 'input-error' : ''}`}
              value={data.pickupDate || ''}
              onChange={(e) => onChange('pickupDate', e.target.value)}
            />
            {errors.pickupDate && <span className="field-error">{errors.pickupDate}</span>}
          </div>

          {/* Pickup Time */}
          <div className="form-field">
            <label className="field-label">Pickup Time *</label>
            <input
              type="time"
              className={`input-control ${errors.pickupTime ? 'input-error' : ''}`}
              value={data.pickupTime || ''}
              onChange={(e) => onChange('pickupTime', e.target.value)}
            />
            {errors.pickupTime && <span className="field-error">{errors.pickupTime}</span>}
          </div>

          {/* Return Date (Conditional for Round-trip) */}
          {tripType === 'round_trip' && (
            <>
              <div className="form-field">
                <label className="field-label">Return Date *</label>
                <input
                  type="date"
                  className={`input-control ${errors.returnDate ? 'input-error' : ''}`}
                  value={data.returnDate || ''}
                  onChange={(e) => onChange('returnDate', e.target.value)}
                />
                {errors.returnDate && <span className="field-error">{errors.returnDate}</span>}
              </div>
              <div className="form-field">
                <label className="field-label">Return Pickup Time</label>
                <input
                  type="time"
                  className="input-control"
                  value={data.returnTime || ''}
                  onChange={(e) => onChange('returnTime', e.target.value)}
                />
              </div>
            </>
          )}

          {/* Number of Passengers */}
          <div className="form-field">
            <label className="field-label">Passengers *</label>
            <select
              className={`input-control ${errors.passengers ? 'input-error' : ''}`}
              value={data.passengers || '1'}
              onChange={(e) => onChange('passengers', Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 10, 12].map((num) => (
                <option key={num} value={num}>{num} {num === 1 ? 'Passenger' : 'Passengers'}</option>
              ))}
            </select>
            {errors.passengers && <span className="field-error">{errors.passengers}</span>}
          </div>

          {/* Luggage Information */}
          <div className="form-field">
            <label className="field-label">Luggage Pieces</label>
            <select
              className="input-control"
              value={data.luggage || '0'}
              onChange={(e) => onChange('luggage', Number(e.target.value))}
            >
              {[0, 1, 2, 3, 4, 5, 6, 8, 10, 12].map((num) => (
                <option key={num} value={num}>{num} {num === 1 ? 'Bag' : 'Bags'}</option>
              ))}
            </select>
          </div>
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
            type="submit"
            className="btn btn-primary btn-md"
          >
            Continue to Vehicle Category &rarr;
          </button>
        </div>
      </form>
    </div>
  );
};

export default Step2TripDetails;

