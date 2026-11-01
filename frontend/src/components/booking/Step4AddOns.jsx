import React, { useState, useEffect } from 'react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import './Step4AddOns.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const DEFAULT_ADD_ONS = [
  {
    id: 'child_seat',
    name: 'Child Safety Seat',
    description: 'Forward or rear-facing premium child car seat suitable for infants and toddlers.'
  },
  {
    id: 'meet_greet',
    name: 'Airport Meet & Greet',
    description: 'Driver welcomes you inside the arrivals hall with a personalized name card and luggage assistance.'
  },
  {
    id: 'flight_tracking',
    name: 'Flight Schedule Add-on',
    description: 'Monitoring of flight arrival time with adjusted complimentary waiting window for delays.'
  },
  {
    id: 'extra_stop',
    name: 'En-Route Intermediate Stop',
    description: 'Scheduled quick stop along your travel route for passenger pickups or errands.'
  }
];

export const Step4AddOns = ({ selectedAddOns, onToggleAddOn, onNext, onPrev }) => {
  const [addOns, setAddOns] = useState(DEFAULT_ADD_ONS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchAddOns = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/pricing/add-ons`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          // Map without exposing unapproved prices
          const mapped = json.data.map(item => ({
            id: item.id,
            name: item.id === 'flight_tracking' ? 'Flight Schedule Add-on' : item.name,
            description: item.description
          }));
          setAddOns(mapped);
        }
      } catch (err) {
        console.warn('API add-on service unavailable; using standard catalog.', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAddOns();
  }, []);

  return (
    <div className="booking-step step-add-ons">
      <div className="step-intro">
        <h3 className="step-title">Select Optional Add-Ons</h3>
        <p className="step-subtitle">Customize your trip with optional service amenities.</p>
      </div>

      <div className="add-ons-grid">
        {addOns.map((item) => {
          const isSelected = selectedAddOns.includes(item.id);

          return (
            <Card
              key={item.id}
              glass
              className={`add-on-card ${isSelected ? 'selected' : ''}`}
              onClick={() => onToggleAddOn(item.id)}
            >
              <div className="add-on-card-header">
                <Badge variant={isSelected ? 'gold' : 'default'}>Optional</Badge>
                <div className={`selection-checkbox ${isSelected ? 'active' : ''}`}>
                  {isSelected && <span className="checkmark">&#10003;</span>}
                </div>
              </div>

              <h4 className="add-on-name">{item.name}</h4>
              <p className="add-on-desc">{item.description}</p>

              <div className="add-on-rate-indicator">
                <span className="inr-label">INR (₹) pricing — rates to be announced</span>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="add-ons-disclaimer">
        <p className="text-muted">
          Add-on selections are preferences only. Availability and confirmation will be subject to service arrangements.
        </p>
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
          onClick={onNext}
        >
          Review Booking Summary &rarr;
        </button>
      </div>
    </div>
  );
};

export default Step4AddOns;

