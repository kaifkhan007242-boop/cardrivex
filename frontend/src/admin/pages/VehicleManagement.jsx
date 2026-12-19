import React, { useState, useEffect, useCallback } from 'react';
import { useAdminApi } from '../hooks/useAdminApi';
import './VehicleManagement.css';

export default function VehicleManagement() {
  const { getVehicles, updateVehicleStatus } = useAdminApi();

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [actionNotice, setActionNotice] = useState('');

  const fetchFleet = useCallback(async () => {
    setLoading(true);
    const res = await getVehicles({ category: categoryFilter });
    if (res.success && Array.isArray(res.data)) {
      setVehicles(res.data);
    }
    setLoading(false);
  }, [getVehicles, categoryFilter]);

  useEffect(() => {
    fetchFleet();
  }, [fetchFleet]);

  const handleToggleActive = async (vehicleId, currentActive) => {
    setActionNotice('');
    const nextState = !currentActive;
    const res = await updateVehicleStatus(vehicleId, nextState);
    if (res.success && res.data) {
      setVehicles(prev => prev.map(v => v.id === vehicleId ? { ...v, is_active: nextState } : v));
      setActionNotice(`Vehicle status updated to ${nextState ? 'Active' : 'Inactive'}`);
      setTimeout(() => setActionNotice(''), 3000);
    }
  };

  return (
    <div className="fleet-page-container">
      {/* 1. CONTROLS BAR */}
      <div className="fleet-controls-bar">
        <div className="category-pills-wrap">
          {['all', 'sedan', 'executive', 'luxury', 'suv', 'van'].map(cat => (
            <button
              key={cat}
              type="button"
              className={`cat-pill-btn ${categoryFilter === cat ? 'active' : ''}`}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat === 'all' ? 'All Fleet' : cat.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="fleet-meta-counts">
          <span className="count-pill">
            Total Classes: <strong>{vehicles.length}</strong>
          </span>
          <span className="count-pill active-count">
            Active: <strong>{vehicles.filter(v => v.is_active).length}</strong>
          </span>
        </div>
      </div>

      {actionNotice && (
        <div className="fleet-alert-notice">
          ✅ {actionNotice}
        </div>
      )}

      {/* 2. FLEET CARDS GRID */}
      {loading ? (
        <div className="fleet-loading">
          <div className="spinner-large"></div>
          <p>Loading fleet specifications...</p>
        </div>
      ) : vehicles.length === 0 ? (
        <div className="fleet-empty">
          <span>🚘</span>
          <h3>No Vehicles Listed</h3>
          <p>No vehicles found for the selected category.</p>
        </div>
      ) : (
        <div className="fleet-cards-grid">
          {vehicles.map(v => (
            <div key={v.id} className={`fleet-card ${!v.is_active ? 'card-inactive' : ''}`}>
              <div className="fleet-card-header">
                <div>
                  <span className="fleet-cat-badge">{v.category.toUpperCase()}</span>
                  <h3 className="fleet-name">{v.name}</h3>
                </div>
                <div className="toggle-switch-wrap">
                  <label className="switch" title="Toggle Fleet Active Status">
                    <input
                      type="checkbox"
                      checked={Boolean(v.is_active)}
                      onChange={() => handleToggleActive(v.id, v.is_active)}
                    />
                    <span className="slider round"></span>
                  </label>
                  <span className={`status-text ${v.is_active ? 'text-active' : 'text-inactive'}`}>
                    {v.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              <div className="fleet-capacities">
                <div className="cap-item">
                  <span className="cap-icon">👤</span>
                  <span>Up to <strong>{v.passenger_capacity}</strong> Passengers</span>
                </div>
                <div className="cap-item">
                  <span className="cap-icon">🧳</span>
                  <span>Up to <strong>{v.luggage_capacity}</strong> Luggage</span>
                </div>
              </div>

              <div className="fleet-features-list">
                {Array.isArray(v.features) && v.features.map((feat, idx) => (
                  <span key={idx} className="feat-chip">✓ {feat}</span>
                ))}
              </div>

              <div className="fleet-card-footer">
                <span className="fleet-tariff-label">Rate Baseline:</span>
                <span className="fleet-tariff-val font-mono">
                  INR Pricing Active (Tariff Verified)
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

