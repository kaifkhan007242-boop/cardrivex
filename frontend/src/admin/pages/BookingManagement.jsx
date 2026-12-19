import React, { useState, useEffect, useCallback } from 'react';
import { useAdminApi } from '../hooks/useAdminApi';
import './BookingManagement.css';

export default function BookingManagement({ initialSelectedBookingId, onOpenDispatch }) {
  const { getBookings, getBooking, updateBookingStatus } = useAdminApi();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Action status state
  const [actionFeedback, setActionFeedback] = useState(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const loadBookingDetails = useCallback(async (id) => {
    setActionFeedback(null);
    const res = await getBooking(id);
    if (res.success && res.data) {
      setSelectedBooking(res.data);
    }
  }, [getBooking]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    const res = await getBookings({
      status: statusFilter,
      search: searchQuery,
      startDate,
      endDate
    });
    if (res.success && Array.isArray(res.data)) {
      setBookings(res.data);
    }
    setLoading(false);
  }, [getBookings, statusFilter, searchQuery, startDate, endDate]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  // Load initial booking if passed
  useEffect(() => {
    if (initialSelectedBookingId) {
      loadBookingDetails(initialSelectedBookingId);
    }
  }, [initialSelectedBookingId, loadBookingDetails]);

  const handleStatusTransition = async (bookingId, newStatus, reason = '') => {
    setIsUpdatingStatus(true);
    setActionFeedback(null);

    const res = await updateBookingStatus(bookingId, newStatus, reason);
    setIsUpdatingStatus(false);

    if (res.success) {
      setActionFeedback({ type: 'success', message: res.message });
      // Update local item
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: newStatus } : b));
      if (selectedBooking && selectedBooking.id === bookingId) {
        setSelectedBooking(prev => ({ ...prev, status: newStatus }));
      }
    } else {
      setActionFeedback({ type: 'error', message: res.message || 'Status transition failed' });
    }
  };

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
    if (!status) return 'PENDING';
    return status.replace('_', ' ').toUpperCase();
  };

  return (
    <div className="bookings-page-container">
      {/* 1. CONTROLS BAR: SEARCH & FILTERS */}
      <div className="bookings-controls-bar">
        <div className="search-wrap">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="admin-search-input"
            placeholder="Search by Reference, Customer, Phone, or City..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button type="button" className="clear-search-btn" onClick={() => setSearchQuery('')}>✕</button>
          )}
        </div>

        <div className="date-filters-wrap">
          <div className="date-filter-item">
            <label>From:</label>
            <input
              type="date"
              className="admin-date-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="date-filter-item">
            <label>To:</label>
            <input
              type="date"
              className="admin-date-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          {(startDate || endDate) && (
            <button
              type="button"
              className="clear-dates-btn"
              onClick={() => { setStartDate(''); setEndDate(''); }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* 2. STATUS FILTER TABS */}
      <div className="status-filter-pills">
        {[
          { id: 'all', label: 'All Reservations' },
          { id: 'pending', label: 'Pending Review' },
          { id: 'confirmed', label: 'Confirmed' },
          { id: 'driver_assigned', label: 'Driver Assigned' },
          { id: 'completed', label: 'Completed' },
          { id: 'cancelled', label: 'Cancelled' }
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            className={`status-pill-btn ${statusFilter === tab.id ? 'active' : ''}`}
            onClick={() => setStatusFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3. BOOKINGS TABLE */}
      <div className="bookings-table-wrapper">
        {loading ? (
          <div className="table-loading-state">
            <div className="spinner-large"></div>
            <p>Fetching reservation registry...</p>
          </div>
        ) : bookings.length === 0 ? (
          <div className="table-empty-state">
            <span className="empty-icon">📂</span>
            <h3>No Reservations Found</h3>
            <p>No bookings match your current filter parameters.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="admin-data-table full-table">
              <thead>
                <tr>
                  <th>Booking Reference</th>
                  <th>Customer Information</th>
                  <th>Trip Date & Timing</th>
                  <th>Pickup & Destination</th>
                  <th>Vehicle Class</th>
                  <th>Fare (INR)</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map(b => (
                  <tr key={b.id} className={selectedBooking?.id === b.id ? 'selected-row' : ''}>
                    <td className="ref-cell font-mono">{b.booking_reference}</td>
                    <td>
                      <div className="customer-cell">
                        <span className="customer-name">{b.customer_name}</span>
                        <span className="customer-phone">{b.customer_phone}</span>
                      </div>
                    </td>
                    <td>
                      <div className="route-cell">
                        <span className="route-date font-mono">{b.pickup_date} {b.pickup_time}</span>
                        <span className="trip-type-tag">
                          {b.trip_type ? b.trip_type.replace('_', ' ').toUpperCase() : 'ONE WAY'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="route-cell">
                        <span className="route-pickup" title={b.pickup_address}>From: {b.pickup_address}</span>
                        <span className="route-dropoff" title={b.dropoff_address}>To: {b.dropoff_address || 'As Directed'}</span>
                      </div>
                    </td>
                    <td>
                      <span className="category-tag">{b.category?.toUpperCase() || 'SEDAN'}</span>
                      {b.assigned_driver_name && (
                        <div className="driver-assigned-tag">
                          👨‍✈️ {b.assigned_driver_name}
                        </div>
                      )}
                    </td>
                    <td className="font-mono font-bold text-gold">
                      ₹{Number(b.total_fare || 0).toLocaleString('en-IN')}
                    </td>
                    <td>
                      <span className={`status-badge ${getStatusBadgeClass(b.status)}`}>
                        {formatStatus(b.status)}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="table-action-btn primary"
                        onClick={() => loadBookingDetails(b.id)}
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. DETAIL INSPECTOR DRAWER / MODAL */}
      {selectedBooking && (
        <div className="booking-modal-backdrop" onClick={() => setSelectedBooking(null)}>
          <div className="booking-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="modal-sub-label">Reservation Record</span>
                <h2 className="modal-title font-mono text-gold">{selectedBooking.booking_reference}</h2>
              </div>
              <button
                type="button"
                className="close-modal-btn"
                onClick={() => setSelectedBooking(null)}
              >
                ✕
              </button>
            </div>

            {actionFeedback && (
              <div className={`modal-feedback ${actionFeedback.type === 'error' ? 'feedback-error' : 'feedback-success'}`}>
                {actionFeedback.type === 'error' ? '⚠️' : '✅'} {actionFeedback.message}
              </div>
            )}

            <div className="modal-body-scroll">
              {/* CURRENT STATUS BAR */}
              <div className="modal-status-banner">
                <span className="status-label">Operational Status:</span>
                <span className={`status-badge ${getStatusBadgeClass(selectedBooking.status)}`}>
                  {formatStatus(selectedBooking.status)}
                </span>
                {selectedBooking.assigned_driver_name && (
                  <span className="driver-banner-pill">
                    Chauffeur: <strong>{selectedBooking.assigned_driver_name}</strong>
                  </span>
                )}
              </div>

              {/* TWO COLUMN DETAILS GRID */}
              <div className="modal-details-grid">
                {/* Column 1: Customer & Fare */}
                <div className="detail-column">
                  <h4 className="detail-section-title">Passenger Details</h4>
                  <div className="detail-field">
                    <span className="field-lbl">Full Name:</span>
                    <span className="field-val">{selectedBooking.customer_name}</span>
                  </div>
                  <div className="detail-field">
                    <span className="field-lbl">Contact Phone:</span>
                    <span className="field-val font-mono">{selectedBooking.customer_phone}</span>
                  </div>
                  <div className="detail-field">
                    <span className="field-lbl">Email Address:</span>
                    <span className="field-val">{selectedBooking.customer_email || 'N/A'}</span>
                  </div>
                  <div className="detail-field">
                    <span className="field-lbl">Passengers / Luggage:</span>
                    <span className="field-val">
                      {selectedBooking.passenger_count || 1} Pax, {selectedBooking.luggage_count || 0} Bags
                    </span>
                  </div>

                  <h4 className="detail-section-title mt-4">Tariff & Billing</h4>
                  <div className="detail-field">
                    <span className="field-lbl">Total Booking Fare:</span>
                    <span className="field-val font-mono text-gold text-lg">
                      ₹{Number(selectedBooking.total_fare || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="detail-field">
                    <span className="field-lbl">Payment Method:</span>
                    <span className="field-val">{selectedBooking.payment_method?.toUpperCase() || 'CASH ON DISPATCH'}</span>
                  </div>
                  <div className="detail-field">
                    <span className="field-lbl">Payment Status:</span>
                    <span className="field-val">{selectedBooking.payment_status?.toUpperCase() || 'PENDING'}</span>
                  </div>
                </div>

                {/* Column 2: Route & Schedule */}
                <div className="detail-column">
                  <h4 className="detail-section-title">Itinerary & Fleet</h4>
                  <div className="detail-field">
                    <span className="field-lbl">Pickup Date & Time:</span>
                    <span className="field-val font-mono">{selectedBooking.pickup_date} at {selectedBooking.pickup_time}</span>
                  </div>
                  {selectedBooking.trip_type === 'round_trip' && (
                    <div className="detail-field">
                      <span className="field-lbl">Return Schedule:</span>
                      <span className="field-val font-mono">{selectedBooking.return_date} at {selectedBooking.return_time}</span>
                    </div>
                  )}
                  {selectedBooking.trip_type === 'hourly' && (
                    <div className="detail-field">
                      <span className="field-lbl">Chauffeur Hire Duration:</span>
                      <span className="field-val font-mono">{selectedBooking.duration_hours || 4} Hours</span>
                    </div>
                  )}
                  <div className="detail-field">
                    <span className="field-lbl">Pickup Location:</span>
                    <span className="field-val">{selectedBooking.pickup_address}</span>
                  </div>
                  <div className="detail-field">
                    <span className="field-lbl">Dropoff Destination:</span>
                    <span className="field-val">{selectedBooking.dropoff_address || 'As Directed'}</span>
                  </div>
                  <div className="detail-field">
                    <span className="field-lbl">Vehicle Category:</span>
                    <span className="field-val font-bold text-gold">{selectedBooking.vehicle_name || selectedBooking.category}</span>
                  </div>
                  {selectedBooking.flight_number && (
                    <div className="detail-field">
                      <span className="field-lbl">Flight Number:</span>
                      <span className="field-val font-mono">{selectedBooking.flight_number}</span>
                    </div>
                  )}
                  {selectedBooking.special_requests && (
                    <div className="detail-field">
                      <span className="field-lbl">Special Instructions:</span>
                      <span className="field-val font-italic">{selectedBooking.special_requests}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* DISPATCH INTERVALS TIMELINE */}
              {selectedBooking.dispatch_intervals && selectedBooking.dispatch_intervals.length > 0 && (
                <div className="dispatch-intervals-box">
                  <h4 className="detail-section-title">Scheduled Dispatch Intervals</h4>
                  {selectedBooking.dispatch_intervals.map(interval => (
                    <div key={interval.id} className="interval-item">
                      <span className="interval-leg font-bold">[{interval.leg_type.toUpperCase()}]</span>
                      <span className="interval-times font-mono">
                        {new Date(interval.interval_start).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        {' → '}
                        {new Date(interval.interval_end).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="interval-status">{interval.status.toUpperCase()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* MODAL WORKFLOW ACTIONS */}
            <div className="modal-actions-bar">
              {selectedBooking.status === 'pending' && (
                <>
                  <button
                    type="button"
                    className="modal-action-btn btn-confirm"
                    disabled={isUpdatingStatus}
                    onClick={() => handleStatusTransition(selectedBooking.id, 'confirmed')}
                  >
                    ✓ Confirm Booking
                  </button>
                  <button
                    type="button"
                    className="modal-action-btn btn-cancel"
                    disabled={isUpdatingStatus}
                    onClick={() => {
                      const reason = prompt('Please enter cancellation reason:');
                      if (reason !== null) {
                        handleStatusTransition(selectedBooking.id, 'cancelled', reason);
                      }
                    }}
                  >
                    ✕ Reject / Cancel
                  </button>
                </>
              )}

              {selectedBooking.status === 'confirmed' && (
                <>
                  <button
                    type="button"
                    className="modal-action-btn btn-dispatch"
                    onClick={() => {
                      if (onOpenDispatch) {
                        onOpenDispatch(selectedBooking);
                      }
                    }}
                  >
                    🚘 Dispatch Chauffeur
                  </button>
                  <button
                    type="button"
                    className="modal-action-btn btn-cancel"
                    disabled={isUpdatingStatus}
                    onClick={() => {
                      const reason = prompt('Please enter cancellation reason:');
                      if (reason !== null) {
                        handleStatusTransition(selectedBooking.id, 'cancelled', reason);
                      }
                    }}
                  >
                    Cancel Booking
                  </button>
                </>
              )}

              {selectedBooking.status === 'driver_assigned' && (
                <>
                  <button
                    type="button"
                    className="modal-action-btn btn-complete"
                    disabled={isUpdatingStatus}
                    onClick={() => handleStatusTransition(selectedBooking.id, 'completed')}
                  >
                    🏁 Mark Trip Completed
                  </button>
                  <button
                    type="button"
                    className="modal-action-btn btn-dispatch"
                    onClick={() => {
                      if (onOpenDispatch) {
                        onOpenDispatch(selectedBooking);
                      }
                    }}
                  >
                    Reassign Driver
                  </button>
                </>
              )}

              <button
                type="button"
                className="modal-action-btn btn-close"
                onClick={() => setSelectedBooking(null)}
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
