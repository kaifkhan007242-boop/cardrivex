import React from 'react';
import './Footer.css';

const CURRENT_YEAR = new Date().getFullYear();

export const Footer = ({ onOpenAdmin }) => {
  return (
    <footer className="site-footer" id="contact">
      <div className="container footer-container">
        <div className="footer-grid">
          {/* Brand Info */}
          <div className="footer-brand">
            <div className="footer-logo">
              <span className="logo-title">YOUR <span className="text-gold">BRAND</span></span>
              <span className="logo-subtitle">Chauffeur & Fleet Service</span>
            </div>
            <p className="footer-desc">
              Multi-vehicle passenger transportation, airport transfers, corporate transit, and scheduled chauffeur services.
            </p>
            <div className="footer-contact-items">
              <div className="contact-item">
                <span className="contact-label">Service Inquiries:</span>
                <span className="contact-value">Contact details to be announced</span>
              </div>
              <div className="contact-item">
                <span className="contact-label">Currency:</span>
                <span className="contact-value">Indian Rupees (INR — ₹)</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="footer-col">
            <h4 className="footer-col-title">Fleet Classes</h4>
            <ul className="footer-links">
              <li><a href="#fleet">Standard Hybrid Sedan</a></li>
              <li><a href="#fleet">Executive Sedan</a></li>
              <li><a href="#fleet">Premium Luxury Class</a></li>
              <li><a href="#fleet">Spacious SUV</a></li>
              <li><a href="#fleet">Executive Van / Minibus</a></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Services</h4>
            <ul className="footer-links">
              <li><a href="#services">Airport Transfers</a></li>
              <li><a href="#services">City Travel & Point-to-Point</a></li>
              <li><a href="#services">Hourly Chauffeur Service</a></li>
              <li><a href="#services">Group & Event Transfers</a></li>
              <li><a href="#rates">Clear Fare Estimation</a></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Passenger Amenities</h4>
            <ul className="footer-links">
              <li><span className="text-muted">Vehicle Class Specifications</span></li>
              <li><span className="text-muted">Luggage Capacity Guidance</span></li>
              <li><span className="text-muted">Booking Status Updates</span></li>
              <li><span className="text-muted">Selectable Trip Add-Ons</span></li>
              <li><span className="text-muted">One-Way, Round-Trip & Hourly Modes</span></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="footer-bottom">
          <p className="footer-copyright">
            &copy; {CURRENT_YEAR} CardriveX. All rights reserved.
          </p>
          <div className="footer-bottom-links">
            <a href="#">Privacy Policy</a>
            <span className="divider">•</span>
            <a href="#">Terms of Service</a>
            <span className="divider">•</span>
            <a href="#">Service Guidelines</a>
            <span className="divider">•</span>
            <a
              href="/admin"
              className="admin-portal-link"
              onClick={(e) => {
                if (onOpenAdmin) {
                  e.preventDefault();
                  onOpenAdmin();
                }
              }}
            >
              🔒 Dispatch Admin Portal
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
