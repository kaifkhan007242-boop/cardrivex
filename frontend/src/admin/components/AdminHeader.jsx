import React, { useState, useEffect } from 'react';
import './AdminHeader.css';

export default function AdminHeader({ title, subtitle, onToggleMobileMenu, onRefresh, isRefreshing }) {
  const [currentDateTimeIST, setCurrentDateTimeIST] = useState('');

  useEffect(() => {
    const updateTime = () => {
      setCurrentDateTimeIST(
        new Date().toLocaleDateString('en-IN', {
          weekday: 'short',
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Kolkata'
        })
      );
    };

    updateTime();
    const timer = setInterval(updateTime, 60000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="admin-header">
      <div className="admin-header-left">
        <button
          type="button"
          className="admin-mobile-toggle-btn"
          onClick={onToggleMobileMenu}
          aria-label="Open mobile navigation drawer"
        >
          ☰
        </button>
        <div className="admin-header-titles">
          <h1 className="admin-view-title">{title}</h1>
          {subtitle && <p className="admin-view-subtitle">{subtitle}</p>}
        </div>
      </div>

      <div className="admin-header-right">
        <div className="admin-health-pill">
          <span className="health-dot pulse"></span>
          <span className="health-label">System Active (IST)</span>
          <span className="health-time">{currentDateTimeIST}</span>
        </div>

        {onRefresh && (
          <button
            type="button"
            className="admin-refresh-btn"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh current dataset"
          >
            <span className={`refresh-icon ${isRefreshing ? 'spin' : ''}`}>🔄</span>
            <span className="refresh-label">{isRefreshing ? 'Updating...' : 'Refresh'}</span>
          </button>
        )}
      </div>
    </header>
  );
}
