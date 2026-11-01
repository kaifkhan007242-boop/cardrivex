import React, { useState, useEffect } from 'react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import './Step3VehicleCategory.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const DEFAULT_CATEGORIES = [
  {
    id: 'sedan',
    title: 'Standard Sedan',
    name: 'Toyota Camry Hybrid or equivalent',
    category: 'sedan',
    passenger_capacity: 4,
    luggage_capacity: 3,
    description: 'Practical, comfortable transit suited for individual travelers and small parties.'
  },
  {
    id: 'executive',
    title: 'Business / Executive',
    name: 'Mercedes-Benz E-Class or equivalent',
    category: 'executive',
    passenger_capacity: 3,
    luggage_capacity: 2,
    description: 'Refined executive travel with leather seating and dedicated business comfort.'
  },
  {
    id: 'luxury',
    title: 'Luxury First-Class',
    name: 'Mercedes-Benz S-Class or equivalent',
    category: 'luxury',
    passenger_capacity: 3,
    luggage_capacity: 3,
    description: 'Top-tier luxury chauffeur experience with optimal legroom and quiet cabin.'
  },
  {
    id: 'suv',
    title: 'Family SUV',
    name: 'Cadillac Escalade or equivalent',
    category: 'suv',
    passenger_capacity: 6,
    luggage_capacity: 6,
    description: 'Spacious all-wheel drive SUV with ample room for passengers and extra luggage.'
  },
  {
    id: 'van',
    title: 'Executive Van',
    name: 'Mercedes-Benz Sprinter or equivalent',
    category: 'van',
    passenger_capacity: 12,
    luggage_capacity: 12,
    description: 'High-capacity luxury shuttle suited for corporate delegations and large groups.'
  }
];

export const Step3VehicleCategory = ({ selectedCategory, passengerCount, onSelect, onNext, onPrev }) => {
  const [vehicles, setVehicles] = useState(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    const fetchVehicles = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/vehicles`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          // Map backend vehicles to our display structure without exposing USD prices
          const mapped = DEFAULT_CATEGORIES.map(cat => {
            const match = json.data.find(v => v.category === cat.category);
            if (match) {
              return {
                ...cat,
                name: match.name,
                passenger_capacity: match.passenger_capacity,
                luggage_capacity: match.luggage_capacity,
                features: match.features
              };
            }
            return cat;
          });
          setVehicles(mapped);
        }
      } catch (err) {
        // Fallback gracefully without breaking UI
        console.warn('API vehicle category service unavailable; using standard classes.', err);
      } finally {
        setLoading(false);
      }
    };

    fetchVehicles();
  }, []);

  const handleContinue = () => {
    if (!selectedCategory) {
      setErrorMsg('Please select a vehicle category to proceed');
      return;
    }
    setErrorMsg(null);
    onNext();
  };

  return (
    <div className="booking-step step-vehicle-category">
      <div className="step-intro">
        <h3 className="step-title">Select Vehicle Category</h3>
        <p className="step-subtitle">
          Choose a category matching your passenger count and luggage specifications.
        </p>
      </div>

      {errorMsg && <div className="step-alert-error">{errorMsg}</div>}

      <div className="category-cards-grid">
        {vehicles.map((v) => {
          const isSelected = selectedCategory === v.id;
          const isCapacityWarning = passengerCount && passengerCount > v.passenger_capacity;

          return (
            <Card
              key={v.id}
              glass
              className={`category-select-card ${isSelected ? 'selected' : ''}`}
              onClick={() => {
                setErrorMsg(null);
                onSelect(v.id);
              }}
            >
              <div className="category-card-header">
                <Badge variant={isSelected ? 'gold' : 'default'}>{v.title}</Badge>
                <div className={`selection-radio ${isSelected ? 'active' : ''}`}>
                  <span className="radio-dot"></span>
                </div>
              </div>

              <h4 className="category-car-name">{v.name}</h4>
              <p className="category-car-desc">{v.description}</p>

              <div className="category-specs-row">
                <div className="spec-pill">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                  </svg>
                  <span>Up to {v.passenger_capacity} seats</span>
                </div>
                <div className="spec-pill">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                  </svg>
                  <span>{v.luggage_capacity} Bags</span>
                </div>
              </div>

              {isCapacityWarning && (
                <div className="capacity-note">
                  Note: Selected passengers ({passengerCount}) exceeds standard capacity ({v.passenger_capacity}).
                </div>
              )}

              <div className="category-currency-indicator">
                <span className="inr-label">INR (₹) pricing — rates to be announced</span>
              </div>
            </Card>
          );
        })}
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
          className="btn btn-primary btn-md"
          onClick={handleContinue}
        >
          Continue to Add-Ons &rarr;
        </button>
      </div>
    </div>
  );
};

export default Step3VehicleCategory;

