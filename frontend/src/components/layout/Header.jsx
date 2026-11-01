import React, { useState } from 'react';
import Button from '../ui/Button';
import './Header.css';

export const Header = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="container header-container">
        {/* Brand Logo & Tagline */}
        <a href="#" className="brand-logo">
          <div className="logo-symbol">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
              <circle cx="7" cy="17" r="2" />
              <path d="M9 17h6" />
              <circle cx="17" cy="17" r="2" />
            </svg>
          </div>
          <div className="logo-text">
            <span className="logo-title">YOUR <span className="text-gold">BRAND</span></span>
            <span className="logo-subtitle">Chauffeur & Fleet Service</span>
          </div>
        </a>

        {/* Desktop Navigation Links */}
        <nav className="desktop-nav">
          <a href="#booking" className="nav-link">Book Online</a>
          <a href="#fleet" className="nav-link">Our Fleet</a>
          <a href="#rates" className="nav-link">Pricing & Rates</a>
          <a href="#services" className="nav-link">Services</a>
          <a href="#contact" className="nav-link">Contact</a>
        </nav>

        {/* Action Button & Mobile Toggle */}
        <div className="header-actions">
          <Button variant="primary" size="sm" onClick={() => {
            const el = document.getElementById('booking');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}>
            Reserve Ride
          </Button>

          <button
            className={`mobile-menu-btn ${mobileMenuOpen ? 'open' : ''}`}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            <span className="hamburger-bar"></span>
            <span className="hamburger-bar"></span>
            <span className="hamburger-bar"></span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="mobile-drawer">
          <nav className="mobile-nav">
            <a href="#booking" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Book Online</a>
            <a href="#fleet" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Our Fleet</a>
            <a href="#rates" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Pricing & Rates</a>
            <a href="#services" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Services</a>
            <a href="#contact" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Contact</a>
            <div className="mobile-drawer-cta">
              <Button variant="primary" size="md" className="w-full" onClick={() => {
                setMobileMenuOpen(false);
                const el = document.getElementById('booking');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}>
                Book Now
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;
