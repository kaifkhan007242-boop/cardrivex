import React, { useState, useEffect, useCallback } from 'react';
import { useAdminApi } from '../hooks/useAdminApi';
import './AdminDashboard.css';

export default function AdminDashboard({ onNavigateTab, onSelectBooking }) {
  const { getDashboardStats } = useAdminApi();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await getDashboardStats();
    if (res.success && res.data) {
      setStats(res.data);
    } else {
      setError(res.message || 'Failed to load dashboard operational statistics.');
    }
    setLoading(false);
  }, [getDashboardStats]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'confirmed': return 'badge-confirmed';
      case 'driver_assigned': return 'badge-assigned';
      case 'completed': return 'badge-completed';
      case 'cancelled': return 'badge-cancelled';
      case 'pending':
      default: return 'badge-pending';
    }
  };

  const formatStatus = (status) => {
    if (!status) return 'Pending';
    return status.replace('_', ' ').toUpperCase();
  };

  if (loading) {
    return (
      <div className="admin-dashboard-loading">
        <div className="spinner-large"></div>
        <p>Loading real-time operational telemetry...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="admin-dashboard-error">
        <div className="error-icon">⚠️</div>
        <h3>Telemetry Retrieval Failed</h3>
        <p>{error || 'An unexpected error occurred while communicating with the dispatch server.'}</p>
        <button type="button" className="retry-btn" onClick={loadStats}>
          Retry Connection
        </button>
      </div>
    );
  }

  const { kpi, drivers, fleet, revenue, recentBookings, recentAudit } = stats;

  return (
    <div className="admin-dashboard-container">
      {/* 1. TOP OPERATIONAL STATS BAR */}
      <div className="dashboard-stats-grid">
        <div className="stat-card stat-total" onClick={() => onNavigateTab('bookings')}>
          <div className="stat-header">
            <span className="stat-title">Total Bookings</span>
            <span className="stat-icon">📑</span>
          </div>
          <div className="stat-value">{kpi.totalBookings}</div>
          <div className="stat-meta">Active reservation logs</div>
        </div>

        <div className="stat-card stat-pending" onClick={() => onNavigateTab('bookings')}>
          <div className="stat-header">
            <span className="stat-title">Pending Action</span>
            <span className="stat-icon">⏳</span>
          </div>
          <div className="stat-value text-amber">{kpi.pendingBookings}</div>
          <div className="stat-meta">Awaiting confirmation review</div>
        </div>

        <div className="stat-card stat-confirmed" onClick={() => onNavigateTab('bookings')}>
          <div className="stat-header">
            <span className="stat-title">Confirmed Trips</span>
            <span className="stat-icon">✓</span>
          </div>
          <div className="stat-value text-blue">{kpi.confirmedBookings}</div>
          <div className="stat-meta">Ready for chauffeur dispatch</div>
        </div>

        <div className="stat-card stat-assigned" onClick={() => onNavigateTab('bookings')}>
          <div className="stat-header">
            <span className="stat-title">Driver Assigned</span>
            <span className="stat-icon">🚘</span>
          </div>
          <div className="stat-value text-gold">{kpi.assignedBookings}</div>
          <div className="stat-meta">Chauffeur dispatched</div>
        </div>

        <div className="stat-card stat-completed">
          <div className="stat-header">
            <span className="stat-title">Completed Trips</span>
            <span className="stat-icon">🏁</span>
          </div>
          <div className="stat-value text-emerald">{kpi.completedBookings}</div>
          <div className="stat-meta">Successfully serviced</div>
        </div>

        <div className="stat-card stat-revenue">
          <div className="stat-header">
            <span className="stat-title">Booked Value (INR)</span>
            <span className="stat-icon">₹</span>
          </div>
          <div className="stat-value text-gold">₹{Number(revenue.totalINR).toLocaleString('en-IN')}</div>
          <div className="stat-meta">₹{Number(revenue.pendingINR).toLocaleString('en-IN')} in pipeline</div>
        </div>
      </div>

      {/* 2. FLEET & CHAUFFEUR ROSTER TELEMETRY */}
      <div className="dashboard-operational-gauges">
        <div className="gauge-panel">
          <div className="gauge-panel-header">
            <h3 className="gauge-panel-title">👨‍✈️ Chauffeur Roster Status</h3>
            <button
              type="button"
              className="panel-link-btn"
              onClick={() => onNavigateTab('drivers')}
            >
              Manage Drivers →
            </button>
          </div>
          <div className="gauge-bars-wrap">
            <div className="gauge-row">
              <span className="gauge-label">Available on Standby</span>
              <div className="gauge-bar-outer">
                <div
                  className="gauge-bar-fill bar-available"
                  style={{ width: `${(drivers.available / (drivers.total || 1)) * 100}%` }}
                ></div>
              </div>
              <span className="gauge-count text-emerald">{drivers.available} / {drivers.total}</span>
            </div>

            <div className="gauge-row">
              <span className="gauge-label">Dispatched / Assigned</span>
              <div className="gauge-bar-outer">
                <div
                  className="gauge-bar-fill bar-assigned"
                  style={{ width: `${(drivers.assigned / (drivers.total || 1)) * 100}%` }}
                ></div>
              </div>
              <span className="gauge-count text-gold">{drivers.assigned} / {drivers.total}</span>
            </div>

            <div className="gauge-row">
              <span className="gauge-label">Off Duty / Rest Period</span>
              <div className="gauge-bar-outer">
                <div
                  className="gauge-bar-fill bar-offduty"
                  style={{ width: `${(drivers.offDuty / (drivers.total || 1)) * 100}%` }}
                ></div>
              </div>
              <span className="gauge-count text-muted">{drivers.offDuty} / {drivers.total}</span>
            </div>
          </div>
        </div>

        <div className="gauge-panel">
          <div className="gauge-panel-header">
            <h3 className="gauge-panel-title">🚘 Fleet Readiness</h3>
            <button
              type="button"
              className="panel-link-btn"
              onClick={() => onNavigateTab('vehicles')}
            >
              Fleet Catalog →
            </button>
          </div>
          <div className="gauge-bars-wrap">
            <div className="gauge-row">
              <span className="gauge-label">Active & Certified Fleet</span>
              <div className="gauge-bar-outer">
                <div
                  className="gauge-bar-fill bar-available"
                  style={{ width: `${(fleet.active / (fleet.total || 1)) * 100}%` }}
                ></div>
              </div>
              <span className="gauge-count text-emerald">{fleet.active} / {fleet.total}</span>
            </div>

            <div className="gauge-row">
              <span className="gauge-label">Maintenance / Inactive</span>
              <div className="gauge-bar-outer">
                <div
                  className="gauge-bar-fill bar-offduty"
                  style={{ width: `${(fleet.inactive / (fleet.total || 1)) * 100}%` }}
                ></div>
              </div>
              <span className="gauge-count text-muted">{fleet.inactive} / {fleet.total}</span>
            </div>

            <div className="fleet-quick-features">
              <span className="fleet-pill">5 Vehicle Categories</span>
              <span className="fleet-pill">All-India Luxury Permit</span>
              <span className="fleet-pill">Deterministic Dispatch</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. RECENT RESERVATIONS & AUDIT LOGS */}
      <div className="dashboard-tables-grid">
        {/* RECENT BOOKINGS */}
        <div className="dashboard-table-card">
          <div className="dashboard-table-header">
            <div>
              <h3 className="table-card-title">Recent Reservations</h3>
              <p className="table-card-sub">Real-time customer bookings from the 5-step wizard</p>
            </div>
            <button
              type="button"
              className="view-all-btn"
              onClick={() => onNavigateTab('bookings')}
            >
              View All ({kpi.totalBookings}) →
            </button>
          </div>

          <div className="table-responsive">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Booking Ref</th>
                  <th>Customer</th>
                  <th>Route / Date</th>
                  <th>Vehicle Class</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings && recentBookings.length > 0 ? (
                  recentBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="ref-cell font-mono">{b.booking_reference}</td>
                      <td>
                        <div className="customer-cell">
                          <span className="customer-name">{b.customer_name}</span>
                          <span className="customer-phone">{b.customer_phone}</span>
                        </div>
                      </td>
                      <td>
                        <div className="route-cell">
                          <span className="route-date">{b.pickup_date} at {b.pickup_time}</span>
                          <span className="route-dropoff" title={b.dropoff_address}>
                            → {b.dropoff_address || 'As Directed'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="category-tag">{b.category?.toUpperCase() || 'SEDAN'}</span>
                      </td>
                      <td>
                        <span className={`status-badge ${getStatusBadgeClass(b.status)}`}>
                          {formatStatus(b.status)}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="table-action-btn"
                          onClick={() => {
                            if (onSelectBooking) onSelectBooking(b.id);
                            onNavigateTab('bookings');
                          }}
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="text-center text-muted py-6">
                      No reservation records currently logged.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* RECENT AUDIT LOGS */}
        <div className="dashboard-table-card audit-card">
          <div className="dashboard-table-header">
            <div>
              <h3 className="table-card-title">Security Audit Stream</h3>
              <p className="table-card-sub">Immutable operational action trail</p>
            </div>
            <button
              type="button"
              className="view-all-btn"
              onClick={() => onNavigateTab('audit')}
            >
              Full Trail →
            </button>
          </div>

          <div className="audit-timeline">
            {recentAudit && recentAudit.length > 0 ? (
              recentAudit.map((log) => (
                <div key={log.id} className="audit-item">
                  <div className="audit-dot"></div>
                  <div className="audit-content">
                    <div className="audit-action-row">
                      <span className="audit-action-tag">{log.action}</span>
                      <span className="audit-time">
                        {new Date(log.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="audit-desc">
                      By <strong className="text-gold">{log.admin_username || 'admin'}</strong> on {log.target_type} #{log.target_id?.slice(0, 8)}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-muted text-center py-6">No audit records recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

