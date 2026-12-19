import React, { useState, useEffect } from 'react';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import Button from './components/ui/Button';
import Card from './components/ui/Card';
import Badge from './components/ui/Badge';
import BookingWizard from './components/booking/BookingWizard';
import AdminApp from './admin/AdminApp';
import './App.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(() => {
    return window.location.pathname.startsWith('/admin') || window.location.hash === '#admin';
  });

  useEffect(() => {
    const handleLocationChange = () => {
      setIsAdminRoute(window.location.pathname.startsWith('/admin') || window.location.hash === '#admin');
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    if (isAdminRoute) return; // Skip vehicle fetch if on admin view
    const fetchVehicles = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/vehicles`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setVehicles(json.data);
        }
      } catch (err) {
        console.warn('API vehicle service unavailable; viewing in offline layout mode.', err);
      } finally {
        setLoading(false);
      }
    };

    fetchVehicles();
  }, [isAdminRoute]);

  if (isAdminRoute) {
    return (
      <AdminApp
        onBackToHome={() => {
          window.history.pushState({}, '', '/');
          setIsAdminRoute(false);
        }}
      />
    );
  }

  const filteredVehicles = activeCategory === 'all'
    ? vehicles
    : vehicles.filter(v => v.category === activeCategory);

  return (
    <div className="app-shell">
      <Header />

      <main className="main-content">
        {/* HERO SECTION */}
        <section className="hero-section">
          <div className="hero-glow"></div>
          <div className="container hero-container">
            <div className="hero-badge-wrap">
              <Badge variant="gold">Multi-Vehicle Chauffeur & Dispatch Service</Badge>
            </div>
            <h1 className="hero-title">
              Professional Passenger Travel, <span className="text-gradient-gold">Tailored to You</span>
            </h1>
            <p className="hero-subtitle">
              Reliable airport transfers, executive city transportation, and hourly chauffeur services across multiple vehicle classes.
            </p>

            <div className="hero-cta-group">
              <Button variant="primary" size="lg" onClick={() => {
                const el = document.getElementById('booking');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}>
                Book Your Ride
              </Button>
              <Button variant="secondary" size="lg" onClick={() => {
                const el = document.getElementById('fleet');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}>
                Explore Fleet Classes
              </Button>
            </div>

            {/* Service Pillars Bar */}
            <div className="hero-metrics">
              <div className="metric-box">
                <span className="metric-num">5</span>
                <span className="metric-label">Vehicle Classes</span>
              </div>
              <div className="metric-divider"></div>
              <div className="metric-box">
                <span className="metric-num">INR (₹)</span>
                <span className="metric-label">Standard Currency</span>
              </div>
              <div className="metric-divider"></div>
              <div className="metric-box">
                <span className="metric-num">Scheduled</span>
                <span className="metric-label">Advance Booking</span>
              </div>
              <div className="metric-divider"></div>
              <div className="metric-box">
                <span className="metric-num">Dispatch</span>
                <span className="metric-label">Ride Management</span>
              </div>
            </div>
          </div>
        </section>

        {/* BOOKING PREVIEW SECTION (Visual only in Phase 3) */}
        <section className="booking-preview-section" id="booking">
          <div className="container">
            <div className="section-header text-center">
              <Badge variant="outline">Reservation Engine Preview</Badge>
              <h2 className="section-title">Schedule Your Trip in Advance</h2>
              <p className="section-subtitle">
                Select your route and schedule to receive clear fare estimates in Indian Rupees (₹).
              </p>
            </div>

            <BookingWizard />
          </div>
        </section>

        {/* FLEET SHOWCASE SECTION */}
        <section className="fleet-section" id="fleet">
          <div className="container">
            <div className="section-header text-center">
              <Badge variant="gold">Fleet Selection</Badge>
              <h2 className="section-title">Available Vehicle Classes</h2>
              <p className="section-subtitle">
                Explore our selection of sedans, luxury executive cars, SUVs, and passenger vans.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="category-filters">
              {['all', 'sedan', 'executive', 'luxury', 'suv', 'van'].map(cat => (
                <button
                  key={cat}
                  type="button"
                  className={`filter-pill ${activeCategory === cat ? 'active' : ''}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat === 'all' ? 'All Classes' : cat.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Fleet Cards Grid */}
            {loading ? (
              <div className="text-center text-muted py-8">Loading available fleet...</div>
            ) : filteredVehicles.length === 0 ? (
              <div className="text-center text-muted py-8">No vehicles currently listed in this class.</div>
            ) : (
              <div className="fleet-grid">
                {filteredVehicles.map(v => (
                  <Card key={v.id} glass className="vehicle-card">
                    <div className="vehicle-card-top">
                      <Badge variant="default">{v.category.toUpperCase()}</Badge>
                      <div className="vehicle-rates">
                        <span className="inr-pricing-label">INR (₹) pricing — rates to be announced</span>
                      </div>
                    </div>

                    <h3 className="vehicle-name">{v.name}</h3>

                    <div className="vehicle-specs">
                      <div className="spec-item">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                        <span>Up to {v.passenger_capacity} Passengers</span>
                      </div>
                      <div className="spec-item">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                        </svg>
                        <span>{v.luggage_capacity} Luggage Pieces</span>
                      </div>
                    </div>

                    <div className="vehicle-features">
                      {Array.isArray(v.features) && v.features.slice(0, 3).map((feat, idx) => (
                        <span key={idx} className="feature-chip">✓ {feat}</span>
                      ))}
                    </div>

                    <div className="vehicle-card-actions">
                      <Button variant="outline" size="sm" className="w-full">
                        Select This Class
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* SERVICE HIGHLIGHTS SECTION */}
        <section className="services-section" id="services">
          <div className="container">
            <div className="section-header text-center">
              <Badge variant="outline">Service Highlights</Badge>
              <h2 className="section-title">Designed for Comfort & Reliability</h2>
            </div>

            <div className="services-grid">
              <Card glass className="service-card">
                <div className="service-icon">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </div>
                <h3>Scheduled Pickups</h3>
                <p>Select your desired pickup date and time in advance for planned travel.</p>
              </Card>

              <Card glass className="service-card">
                <div className="service-icon">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                </div>
                <h3>Fare Calculation</h3>
                <p>View distance-based fare estimates and optional add-ons prior to booking.</p>
              </Card>

              <Card glass className="service-card">
                <div className="service-icon">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                </div>
                <h3>Assigned Drivers</h3>
                <p>Driver and vehicle assignment details will be available for confirmed bookings.</p>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <Footer onOpenAdmin={() => {
        window.history.pushState({}, '', '/admin');
        setIsAdminRoute(true);
      }} />
    </div>
  );
}

export default App;
