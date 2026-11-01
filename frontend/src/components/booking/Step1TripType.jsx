import React from 'react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import './Step1TripType.css';

const TRIP_TYPES = [
  {
    id: 'one_way',
    title: 'One-Way Trip',
    badge: 'Standard Transfer',
    description: 'Point-to-point journey from your pickup location to destination.'
  },
  {
    id: 'round_trip',
    title: 'Round-Trip',
    badge: 'Return Transfer',
    description: 'Two-way transfer with scheduled return service.'
  },
  {
    id: 'hourly',
    title: 'Hourly Rental',
    badge: 'Chauffeur On-Demand',
    description: 'Flexible hourly service for multi-stop schedules and meetings.'
  }
];

export const Step1TripType = ({ value, onChange, onNext }) => {
  return (
    <div className="booking-step step-trip-type">
      <div className="step-intro">
        <h3 className="step-title">Select Trip Type</h3>
        <p className="step-subtitle">Choose the travel format that fits your schedule.</p>
      </div>

      <div className="trip-type-options">
        {TRIP_TYPES.map((type) => {
          const isSelected = value === type.id;
          return (
            <Card
              key={type.id}
              glass
              className={`trip-type-card ${isSelected ? 'selected' : ''}`}
              onClick={() => onChange(type.id)}
            >
              <div className="trip-type-top">
                <Badge variant={isSelected ? 'gold' : 'default'}>{type.badge}</Badge>
                <div className={`selection-radio ${isSelected ? 'active' : ''}`}>
                  <span className="radio-dot"></span>
                </div>
              </div>
              <h4 className="trip-type-title">{type.title}</h4>
              <p className="trip-type-desc">{type.description}</p>
            </Card>
          );
        })}
      </div>

      <div className="step-actions right-align">
        <button
          type="button"
          className="btn btn-primary btn-md"
          onClick={onNext}
        >
          Continue to Trip Details &rarr;
        </button>
      </div>
    </div>
  );
};

export default Step1TripType;

