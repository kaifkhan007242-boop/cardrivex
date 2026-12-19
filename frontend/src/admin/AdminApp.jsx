import React, { useState } from 'react';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext';
import AdminLogin from './pages/AdminLogin';
import AdminSidebar from './components/AdminSidebar';
import AdminHeader from './components/AdminHeader';
import AdminDashboard from './pages/AdminDashboard';
import BookingManagement from './pages/BookingManagement';
import DriverManagement from './pages/DriverManagement';
import VehicleManagement from './pages/VehicleManagement';
import AuditLogs from './pages/AuditLogs';
import AdminSettings from './pages/AdminSettings';
import DispatchModal from './components/DispatchModal';
import './AdminApp.css';

function AdminPortalInner({ onBackToHome }) {
  const { isAuthenticated, isLoading } = useAdminAuth();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [dispatchBooking, setDispatchBooking] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  if (isLoading) {
    return (
      <div className="admin-splash-screen">
        <div className="splash-crest">✦</div>
        <div className="splash-title">CARDRIVEX</div>
        <div className="splash-sub">Verifying Administrative Signature...</div>
        <div className="splash-spinner"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AdminLogin onBackToHome={onBackToHome} />;
  }

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    setRefreshKey(prev => prev + 1);
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleInspectBooking = (id) => {
    setSelectedBookingId(id);
    setActiveTab('bookings');
  };

  const handleOpenDispatchModal = (booking) => {
    setDispatchBooking(booking);
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case 'dashboard':
        return { title: 'Operational Command Center', subtitle: 'Live Fleet Telemetry, Active Inquiries & Key Metrics' };
      case 'bookings':
        return { title: 'Reservations & Booking Dispatch', subtitle: 'Review, Confirm, Assign and Track All Customer Rides' };
      case 'drivers':
        return { title: 'Chauffeur Roster & Shift Status', subtitle: 'Duty Rostering, Commercial License Records & Availability' };
      case 'vehicles':
        return { title: 'Luxury Fleet Specifications', subtitle: 'Active Fleet Toggles, Class Categories & Capacities' };
      case 'audit':
        return { title: 'Security & Administrative Audit Stream', subtitle: 'Immutable Append-Only Audit Trail of All Operator Actions' };
      case 'settings':
        return { title: 'Security Credentials & Access', subtitle: 'Operator Credentials and Token Version Session Invalidation' };
      default:
        return { title: 'Operations Suite', subtitle: 'CardriveX Administrative Portal' };
    }
  };

  const tabInfo = getTabTitle();

  return (
    <div className="admin-portal-layout">
      {/* SIDEBAR NAVIGATION */}
      <AdminSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onBackToHome={onBackToHome}
        isMobileOpen={isMobileMenuOpen}
        setIsMobileOpen={setIsMobileMenuOpen}
      />

      {/* MAIN VIEWPORT */}
      <div className="admin-main-viewport">
        <AdminHeader
          title={tabInfo.title}
          subtitle={tabInfo.subtitle}
          onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          onRefresh={handleManualRefresh}
          isRefreshing={isRefreshing}
        />

        <main className="admin-content-area" key={refreshKey}>
          {activeTab === 'dashboard' && (
            <AdminDashboard
              onNavigateTab={setActiveTab}
              onSelectBooking={handleInspectBooking}
            />
          )}

          {activeTab === 'bookings' && (
            <BookingManagement
              initialSelectedBookingId={selectedBookingId}
              onOpenDispatch={handleOpenDispatchModal}
            />
          )}

          {activeTab === 'drivers' && (
            <DriverManagement />
          )}

          {activeTab === 'vehicles' && (
            <VehicleManagement />
          )}

          {activeTab === 'audit' && (
            <AuditLogs />
          )}

          {activeTab === 'settings' && (
            <AdminSettings />
          )}
        </main>
      </div>

      {/* MODAL: DISPATCH CHAUFFEUR ASSIGNMENT */}
      {dispatchBooking && (
        <DispatchModal
          booking={dispatchBooking}
          onClose={() => setDispatchBooking(null)}
          onSuccess={() => {
            setDispatchBooking(null);
            handleManualRefresh();
          }}
        />
      )}
    </div>
  );
}

export default function AdminApp({ onBackToHome }) {
  return (
    <AdminAuthProvider>
      <AdminPortalInner onBackToHome={onBackToHome} />
    </AdminAuthProvider>
  );
}

