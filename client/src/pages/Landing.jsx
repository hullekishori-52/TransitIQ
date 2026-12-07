import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bus, Shield, MapPin, Bell, Navigation, Activity, ArrowRight, Compass } from "lucide-react";

export default function Landing() {
  const navigate = useNavigate();

  const enterAsPassengerDemo = () => {
    localStorage.setItem("token", "demo-passenger-token");
    localStorage.setItem(
      "user",
      JSON.stringify({
        id: "demo-passenger-id",
        name: "Demo Commuter",
        email: "passenger.demo@transitiq.org",
        role: "passenger",
        passengerType: "daily",
      })
    );
    navigate("/dashboard");
  };

  const enterAsAuthorityDemo = () => {
    localStorage.setItem("token", "demo-authority-token");
    localStorage.setItem(
      "user",
      JSON.stringify({
        id: "demo-authority-id",
        name: "Transport Authority Director",
        email: "authority.demo@transitiq.org",
        role: "admin",
      })
    );
    navigate("/authority");
  };

  return (
    <div className="landing-page">
      <div className="landing-overlay" />

      {/* Top Navbar */}
      <header className="landing-header">
        <div className="landing-brand">
          <div className="brand-icon">
            <Bus size={22} color="#ffffff" />
          </div>
          <div>
            <h1 className="brand-title">TransitIQ</h1>
            <span className="brand-subtitle">SMART TRANSIT PLATFORM</span>
          </div>
        </div>

        <div className="landing-nav-actions">
          <span className="prototype-badge">PROTOTYPE SIMULATION MODE</span>
          <button className="btn btn-secondary" onClick={() => navigate("/login")}>
            Sign In
          </button>
          <button className="btn btn-primary" onClick={() => navigate("/register")}>
            Register
          </button>
        </div>
      </header>

      {/* Main Split Section */}
      <main className="landing-content">
        {/* Left Hero Section */}
        <div className="landing-hero-left">
          <div className="live-fleet-tag">
            <Activity size={14} className="tag-pulse" />
            <span>LIVE FLEET TRACKING</span>
          </div>

          <h2 className="hero-headline">
            Know Your Bus.<br />
            Know Your Time.<br />
            <span className="text-cyan">Travel Smarter.</span>
          </h2>

          <p className="hero-description">
            TransitIQ is an intelligent real-time public transport tracking and passenger assistance platform.
            Locate active buses on live radar, check real-time arrival ETAs, discover your nearest boarding stop,
            and monitor fleet operations across Maharashtra transit networks.
          </p>

          <div className="hero-features-list">
            <div className="feature-item">
              <Compass size={18} color="#38bdf8" />
              <span>Real-Time Multi-Bus GPS Radar</span>
            </div>
            <div className="feature-item">
              <MapPin size={18} color="#10b981" />
              <span>Instant Nearest Stop & Distance Engine</span>
            </div>
            <div className="feature-item">
              <Bell size={18} color="#f59e0b" />
              <span>Live Approaching Alerts & ETA Timers</span>
            </div>
          </div>
        </div>

        {/* Right Portal Cards Section */}
        <div className="landing-cards-right">
          {/* Card A: Passenger */}
          <div className="portal-card passenger-card">
            <div className="portal-card-header">
              <div className="portal-icon-box passenger-icon">
                <Navigation size={26} color="#38bdf8" />
              </div>
              <span className="portal-badge">PASSENGER PORTAL</span>
            </div>

            <h3>Continue as Passenger</h3>
            <p className="portal-description">
              Track buses live on map, calculate walking distance to nearest stops, check arrival ETAs, and plan smart journeys.
            </p>

            <div className="portal-tags">
              <span className="portal-tag">Live Map</span>
              <span className="portal-tag">ETA Alerts</span>
              <span className="portal-tag">Journey Plan</span>
            </div>

            <div className="portal-actions">
              <button className="btn btn-primary btn-block" onClick={() => navigate("/login")}>
                <span>Passenger Login</span>
                <ArrowRight size={16} />
              </button>
              <button className="btn btn-secondary btn-block" onClick={enterAsPassengerDemo}>
                ⚡ Launch Passenger Demo
              </button>
            </div>
          </div>

          {/* Card B: Transport Authority */}
          <div className="portal-card authority-card">
            <div className="portal-card-header">
              <div className="portal-icon-box authority-icon">
                <Shield size={26} color="#10b981" />
              </div>
              <span className="portal-badge authority-badge">AUTHORITY CONTROL</span>
            </div>

            <h3>Continue as Transport Authority</h3>
            <p className="portal-description">
              Command center for fleet management, live GPS tracking, route & driver assignments, delay monitoring, and analytics.
            </p>

            <div className="portal-tags">
              <span className="portal-tag">Live Fleet</span>
              <span className="portal-tag">Bus Management</span>
              <span className="portal-tag">Alerts & Analytics</span>
            </div>

            <div className="portal-actions">
              <button className="btn btn-primary btn-authority btn-block" onClick={() => navigate("/login")}>
                <span>Authority Portal</span>
                <ArrowRight size={16} />
              </button>
              <button className="btn btn-secondary btn-block" onClick={enterAsAuthorityDemo}>
                ⚡ Launch Authority Demo
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Disclaimer */}
      <footer className="landing-footer">
        <div className="disclaimer-banner">
          <strong>TransitIQ Prototype — Demo Simulation Mode</strong>
          <span>Data represents demonstration information unless connected to live driver mobile locations.</span>
        </div>
      </footer>
    </div>
  );
}
