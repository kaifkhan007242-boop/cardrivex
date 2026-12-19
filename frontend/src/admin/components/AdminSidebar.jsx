import React from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';
import './AdminSidebar.css';

export default function AdminSidebar({ activeTab, setActiveTab, onBackToHome, isMobileOpen, setIsMobileOpen }) {
  const { admin, logout } = useAdminAuth();

  const navItems = [
    { id: 'dashboard', label: 'Command Center', icon: '📊', badge: null },
    { id: 'bookings', label: 'Reservations & Bookings', icon: '📅', badge: '5' },
    { id: 'drivers', label: 'Chauffeur Roster', icon: '👨‍✈️', badge: null },
    { id: 'vehicles', label: 'Fleet Management', icon: '🚘', badge: null },
    { id: 'audit', label: 'Security & Audit Logs', icon: '🛡️', badge: null },
    { id: 'settings', label: 'Security Credentials', icon: '🔑', badge: null }
  ];

  const handleSelect = (id) => {
    setActiveTab(id);
    if (setIsMobileOpen) {
      setIsMobileOpen(false);
    }
  };

  return (
    <>
      {isMobileOpen && (
        <div className="admin-sidebar-backdrop" onClick={() => setIsMobileOpen(false)} />
      )}
      <aside className={`admin-sidebar ${isMobileOpen ? 'mobile-open' : ''}`}>
        <div className="admin-sidebar-brand">
          <div className="sidebar-brand-crest">✦</div>
          <div className="sidebar-brand-text">
            <span className="brand-name">CARDRIVEX</span>
            <span className="brand-sub">OPERATIONS SUITE</span>
          </div>
        </div>

        <div className="admin-sidebar-nav">
          <div className="sidebar-section-title">DISPATCH & CONTROL</div>
          <ul className="sidebar-nav-list">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleSelect(item.id)}
                  >
                    <span className="nav-item-icon">{item.icon}</span>
                    <span className="nav-item-label">{item.label}</span>
                    {item.badge && <span className="nav-item-badge">{item.badge}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="admin-sidebar-footer">
          <div className="sidebar-user-card">
            <div className="user-avatar">
              {admin?.username ? admin.username.slice(0, 2).toUpperCase() : 'AD'}
            </div>
            <div className="user-info">
              <span className="user-name">{admin?.displayName || admin?.username || 'Administrator'}</span>
              <span className="user-role-badge">
                {(admin?.role || 'admin').replace('_', ' ').toUpperCase()}
              </span>
            </div>
          </div>

          <div className="sidebar-footer-actions">
            <button
              type="button"
              className="sidebar-action-btn public-site-btn"
              onClick={onBackToHome}
              title="Return to Public Customer Website"
            >
              🌐 Public Site
            </button>
            <button
              type="button"
              className="sidebar-action-btn logout-btn"
              onClick={logout}
              title="End Secure Session"
            >
              🚪 Sign Out
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

