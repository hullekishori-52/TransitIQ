import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bus,
  MapPin,
  Navigation,
  Search,
  Bell,
  Clock,
  Gauge,
  ArrowRight,
  Compass,
  CheckCircle,
  AlertTriangle,
  RotateCw,
  QrCode,
  Sliders,
  ChevronRight,
  ShieldCheck,
  User,
  LogOut,
  Map,
  Route as RouteIcon,
  Home,
  Crosshair,
  AlertCircle
} from "lucide-react";
import BusMap from "../components/BusMap";
import InstallPrompt from "../components/InstallPrompt";
import { API_URL } from "../config";

const TEST_PRESETS = [
  { name: "Vishrambag Circle (Sangli)", lat: 16.8455, lng: 74.6015 },
  { name: "Sangli Central Bus Stand (CBS)", lat: 16.8578, lng: 74.5645 },
  { name: "Ganpati Mandir (Sangli)", lat: 16.8540, lng: 74.5680 },
  { name: "Willingdon College Campus", lat: 16.8420, lng: 74.6100 },
  { name: "Miraj Railway Junction", lat: 16.8280, lng: 74.6420 }
];

export default function PassengerDashboard() {
  const navigate = useNavigate();

  // Navigation tab state
  const [activeTab, setActiveTab] = useState("home"); // 'home', 'map', 'find', 'routes', 'profile'
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Core Data
  const [buses, setBuses] = useState([]);
  const [stops, setStops] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState("");
  const [nearestStop, setNearestStop] = useState(null);
  const [selectedBoardingStopId, setSelectedBoardingStopId] = useState("");

  // Passenger GPS Location State
  // Initially inactive until passenger shares or starts GPS
  const [isSharingLocation, setIsSharingLocation] = useState(false);
  const [isUsingRealGps, setIsUsingRealGps] = useState(false);
  const [passengerLocation, setPassengerLocation] = useState(null);
  const [locationError, setLocationError] = useState("");
  const [gpsStatusText, setGpsStatusText] = useState("GPS Inactive");
  const [presetIndex, setPresetIndex] = useState(0);
  const watchIdRef = useRef(null);

  // Commute Mode & Pass
  const [passengerMode, setPassengerMode] = useState("daily");
  const [commuterPass, setCommuterPass] = useState(null);
  const [savedRoutes, setSavedRoutes] = useState([]);

  // Modals & Panels
  const [showJourneyPlanner, setShowJourneyPlanner] = useState(false);
  const [journeySource, setJourneySource] = useState("");
  const [journeyDestination, setJourneyDestination] = useState("Swargate Station");
  const [journeyResults, setJourneyResults] = useState([]);

  // Notifications & Alerts
  const [alerts, setAlerts] = useState([
    { id: 1, title: "Sangli Express (#MH10AB1234)", msg: "Approaching Vishrambag Circle in 4 mins", type: "approaching" },
    { id: 2, title: "Service Notice", msg: "Regular schedules operating on Swargate route", type: "info" }
  ]);
  const [showAlertsDropdown, setShowAlertsDropdown] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  // E-Ticket
  const [issuedTicket, setIssuedTicket] = useState(null);

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const userName = user.name || "Passenger";

  // Logout & cleanup
  const handleLogout = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // 1. Start Location Sharing (Real Mobile / Laptop GPS)
  const startRealGps = () => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your mobile browser.");
      setGpsStatusText("GPS Unsupported");
      return;
    }

    setIsUsingRealGps(true);
    setIsSharingLocation(true);
    setLocationError("");
    setGpsStatusText("Acquiring GPS coordinates...");

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setPassengerLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setLocationError("");
        setGpsStatusText("GPS ACTIVE");
      },
      (err) => {
        let msg = "Unable to acquire location.";
        if (err.code === 1) {
          msg = "Location permission denied. Please allow location access in your browser or Android site settings.";
        } else if (err.code === 2) {
          msg = "GPS position unavailable. Ensure device location / GPS is turned on in your phone settings.";
        } else if (err.code === 3) {
          msg = "GPS acquisition timed out. Please tap Start Sharing again.";
        }
        setLocationError(msg);
        setGpsStatusText("GPS ERROR");
        setIsUsingRealGps(false);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 15000
      }
    );
  };

  // 2. Stop Location Sharing (Marker disappears from map)
  const stopLocationSharing = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsSharingLocation(false);
    setIsUsingRealGps(false);
    setPassengerLocation(null); // Clear coordinates so blue marker disappears
    setGpsStatusText("GPS PAUSED");
    setLocationError("");
  };

  // 3. Demo Preset Option (Clearly labeled for testing without moving outside)
  const selectPresetLocation = (idx) => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsUsingRealGps(false);
    setIsSharingLocation(true);
    setPresetIndex(idx);
    const preset = TEST_PRESETS[idx];
    setPassengerLocation({
      latitude: preset.lat,
      longitude: preset.lng,
      isDemo: true
    });
    setGpsStatusText("DEMO PRESET ACTIVE");
    setLocationError("");
  };

  // 4. Clean up GPS watcher on component unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, []);

  // Lock body scroll when modal is active
  useEffect(() => {
    if (showJourneyPlanner) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [showJourneyPlanner]);

  // Fetch stops
  const fetchStops = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/stops`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setStops(data.stops || []);
      }
    } catch (e) {
      console.error("Fetch stops error:", e);
    }
  };

  // Fetch passenger profile
  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/passenger/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setPassengerMode(data.user.passengerType || "daily");
          setCommuterPass(data.user.commuterPass || null);
          setSavedRoutes(data.user.savedRoutes || []);
        }
      }
    } catch (e) {
      console.error("Fetch profile error:", e);
    }
  };

  // Fetch Multi-Bus live radar data & suitability
  const fetchRadarData = async () => {
    try {
      const token = localStorage.getItem("token");
      const url = new URL(`${API_URL}/api/location/suitability`);

      // Use passenger coordinates if sharing, else fallback to standard transit center
      const lat = passengerLocation?.latitude ?? 16.8524;
      const lng = passengerLocation?.longitude ?? 74.5815;

      url.searchParams.append("latitude", lat);
      url.searchParams.append("longitude", lng);

      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        setNearestStop(data.nearestStop || null);
        setBuses(data.buses || []);

        setSelectedBusId((curr) =>
          curr && data.buses.some((b) => b._id === curr) ? curr : data.buses[0]?._id || ""
        );

        if (data.nearestStop && !journeySource) {
          setJourneySource(data.nearestStop.name);
        }
      }
    } catch (e) {
      console.error("Radar fetch error:", e);
    }
  };

  // Plan journey
  const handlePlanJourney = () => {
    if (!journeyDestination) return;
    const destLower = journeyDestination.toLowerCase();
    const matched = buses.filter((b) => {
      const routeNames = [b.source, ...(b.route || []), b.destination].map((s) => s.toLowerCase());
      return routeNames.some((r) => r.includes(destLower));
    });
    setJourneyResults(matched);
    setShowJourneyPlanner(true);
  };

  // Issue single ticket
  const handleGenerateTicket = async (bus) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/passenger/ticket`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          sourceStop: nearestStop?.name || "Vishrambag Circle",
          destinationStop: bus?.destination || journeyDestination || "Swargate Station",
          busNumber: bus?.busNumber || "MH10AB1234",
          fare: bus?.estimatedFare || 25
        })
      });

      if (res.ok) {
        const data = await res.json();
        setIssuedTicket(data.ticket);
        alert(`E-Ticket issued! ID: ${data.ticket.ticketId}`);
      }
    } catch (e) {
      console.error("Ticket error:", e);
    }
  };

  // Set bus alert
  const handleSetAlert = (bus) => {
    const newAlert = {
      id: Date.now(),
      title: `${bus.busNumber} (${bus.busName})`,
      msg: `Proximity alarm active: notification will fire when bus is within 1 km of ${nearestStop?.name || "your stop"}`,
      type: "alert"
    };
    setAlerts([newAlert, ...alerts]);
    alert(`Alert enabled for ${bus.busNumber}! You will receive an arrival alert.`);
  };

  // Initial mount load
  useEffect(() => {
    fetchStops();
    fetchProfile();
    // Prompt GPS on entry (can be started manually or auto-requested)
    startRealGps();
  }, []);

  // Poll radar every 4 seconds
  useEffect(() => {
    fetchRadarData();
    const interval = setInterval(fetchRadarData, 4000);
    return () => clearInterval(interval);
  }, [passengerLocation]);

  const selectedBus = buses.find((b) => b._id === selectedBusId) || buses[0];

  // Helper: Haversine distance in km
  const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Number((R * c).toFixed(2));
  };

  // Currently chosen boarding stop (defaults to nearestStop or first stop)
  const chosenBoardingStop =
    stops.find((s) => s._id === selectedBoardingStopId) ||
    nearestStop ||
    stops[0] ||
    null;

  // Passenger distance and travel times to selected boarding stop
  const distanceToBoardingStop =
    passengerLocation && chosenBoardingStop
      ? calculateDistanceKm(
          passengerLocation.latitude,
          passengerLocation.longitude,
          chosenBoardingStop.latitude,
          chosenBoardingStop.longitude
        )
      : null;

  const walkMinutesToStop =
    distanceToBoardingStop != null
      ? Math.max(1, Math.round((distanceToBoardingStop / 4.8) * 60))
      : null;

  const driveMinutesToStop =
    distanceToBoardingStop != null
      ? Math.max(1, Math.round((distanceToBoardingStop / 25) * 60))
      : null;

  // Available buses passing through the selected boarding stop with "Leave Now" advisory calculations
  const availableBusesForStop = chosenBoardingStop
    ? buses
        .filter((b) => {
          const names = [b.source, ...(b.route || []), b.destination].map((s) =>
            (s || "").trim().toLowerCase()
          );
          const stopNameLower = chosenBoardingStop.name.trim().toLowerCase();
          return names.some(
            (n) => n === stopNameLower || n.includes(stopNameLower) || stopNameLower.includes(n)
          );
        })
        .map((b) => {
          let busDistToStop = 3.2;
          if (b.location?.latitude && b.location?.longitude) {
            busDistToStop = calculateDistanceKm(
              b.location.latitude,
              b.location.longitude,
              chosenBoardingStop.latitude,
              chosenBoardingStop.longitude
            );
          }
          const busSpeed = b.location?.speed || 32;
          const busEtaMins = Math.max(1, Math.round((busDistToStop / busSpeed) * 60));
          const buffer = walkMinutesToStop != null ? busEtaMins - walkMinutesToStop : null;

          let adviceStatus = "comfortable";
          let adviceText = "";

          if (buffer != null) {
            if (buffer <= 3 && buffer >= -2) {
              adviceStatus = "urgent";
              adviceText = `🚨 LEAVE NOW! You need ${walkMinutesToStop} min walk. Bus arrives in ${busEtaMins} min! Leave your office/college right now.`;
            } else if (buffer > 3) {
              const depDate = new Date(Date.now() + buffer * 60000);
              const depTimeStr = depDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
              adviceStatus = "comfortable";
              adviceText = `⏱️ Leave in ${Math.round(buffer)} mins (around ${depTimeStr}). Walk: ${walkMinutesToStop} min • Bus ETA: ${busEtaMins} min.`;
            } else {
              adviceStatus = "departing";
              adviceText = `⚠️ Bus reaches in ${busEtaMins} min. Walk time is ${walkMinutesToStop} min. Catch next bus instead.`;
            }
          }

          return {
            ...b,
            busDistToStop,
            busEtaMins,
            buffer,
            adviceStatus,
            adviceText
          };
        })
        .sort((a, b) => a.busEtaMins - b.busEtaMins)
    : [];

  const topRecommendedBus = availableBusesForStop[0] || null;

  // Filtered buses for "Find Bus" tab
  const filteredBuses = buses.filter((bus) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q ||
      bus.busNumber?.toLowerCase().includes(q) ||
      bus.busName?.toLowerCase().includes(q) ||
      bus.source?.toLowerCase().includes(q) ||
      bus.destination?.toLowerCase().includes(q) ||
      bus.route?.some((r) => r.toLowerCase().includes(q));

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "on_time" && bus.status === "active") ||
      (statusFilter === "delayed" && bus.status === "delayed") ||
      (statusFilter === "approaching" && bus.distanceToStopKm < 1.5);

    return matchesQuery && matchesStatus;
  });

  return (
    <div className="passenger-app-layout">
      {/* PWA Install Prompt Banner for Mobile */}
      <InstallPrompt />

      {/* 1. TOP NAVIGATION BAR (Fully Mobile Responsive) */}
      <header className="passenger-top-nav">
        <div className="nav-row-main">
          <div className="passenger-brand" onClick={() => setActiveTab("home")}>
            <div className="brand-logo-icon">
              <Bus size={20} color="#ffffff" />
            </div>
            <div>
              <span className="brand-name">TransitIQ</span>
              <span className="brand-badge-demo">LIVE FLEET</span>
            </div>
          </div>

          <div className="nav-right">
            {/* GPS Status Indicator Pill */}
            <div
              className={`gps-indicator-pill ${isSharingLocation ? "active" : "paused"}`}
              title="Tap to toggle live location sharing"
              onClick={isSharingLocation ? stopLocationSharing : startRealGps}
              role="button"
              tabIndex={0}
            >
              <span className="gps-dot" />
              <span>{isSharingLocation ? "GPS ACTIVE" : "GPS PAUSED"}</span>
            </div>

            {/* Notifications Bell */}
            <div className="nav-icon-btn-wrapper">
              <button
                className="nav-icon-btn"
                onClick={() => setShowAlertsDropdown(!showAlertsDropdown)}
                aria-label="Alerts"
              >
                <Bell size={18} />
                {alerts.length > 0 && <span className="bell-badge">{alerts.length}</span>}
              </button>

              {showAlertsDropdown && (
                <div className="alerts-dropdown-menu">
                  <div className="dropdown-title">ETA & Service Alerts</div>
                  {alerts.map((alt) => (
                    <div key={alt.id} className="alert-item">
                      <strong>{alt.title}</strong>
                      <p>{alt.msg}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Profile Avatar */}
            <div className="nav-icon-btn-wrapper">
              <button
                className="profile-avatar-btn"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                aria-label="Profile Menu"
              >
                {userName.charAt(0).toUpperCase()}
              </button>

              {profileDropdownOpen && (
                <div className="profile-dropdown-menu">
                  <div className="dropdown-user-info">
                    <strong>{userName}</strong>
                    <small>{user.email || "passenger@transitiq.org"}</small>
                  </div>
                  <button onClick={() => { setActiveTab("routes"); setProfileDropdownOpen(false); }}>
                    <RouteIcon size={14} /> My Routes & Pass
                  </button>
                  <button onClick={() => { setActiveTab("profile"); setProfileDropdownOpen(false); }}>
                    <User size={14} /> Account Settings
                  </button>
                  <button className="logout-btn" onClick={handleLogout}>
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Second Row for Mobile & Tablet: Search and Journey Planner */}
        <div className="nav-row-search">
          <div className="nav-search-bar">
            <Search size={16} color="#94a3b8" />
            <input
              type="text"
              placeholder="Search destination, bus, or stop..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setActiveTab("find")}
            />
          </div>

          <button
            className="btn-nav-journey"
            onClick={() => setShowJourneyPlanner(true)}
          >
            <Compass size={15} />
            <span>Journey Plan</span>
          </button>
        </div>
      </header>

      {/* 2. PASSENGER LOCATION SHARING CONTROLS (Displayed prominently upon login) */}
      <section className="location-sharing-banner">
        <div className="sharing-info-left">
          <div className="location-pulse-icon">
            <Navigation size={18} color={isSharingLocation ? "#38bdf8" : "#94a3b8"} />
          </div>
          <div className="sharing-text-area">
            <div className="sharing-headline">
              <strong>Passenger Live Location Sharing</strong>
              <span className={`sharing-status-tag ${isSharingLocation ? "active" : "paused"}`}>
                {isSharingLocation ? (isUsingRealGps ? "● Real Device GPS" : "● Demo Preset") : "○ Sharing Stopped"}
              </span>
            </div>

            {locationError && (
              <div className="location-error-alert">
                <AlertCircle size={14} />
                <span>{locationError}</span>
              </div>
            )}

            <div className="sharing-metrics">
              {passengerLocation ? (
                <>
                  <span>📍 GPS: {passengerLocation.latitude.toFixed(4)}, {passengerLocation.longitude.toFixed(4)}</span>
                  {nearestStop && (
                    <span className="nearest-stop-chip">
                      ⭐ Nearest Stop: <strong>{nearestStop.name}</strong> ({nearestStop.distanceKm} km • ~{nearestStop.walkMinutes} min walk)
                    </span>
                  )}
                </>
              ) : (
                <span style={{ color: "#94a3b8" }}>
                  Tap "Start Sharing Location" to show your position and calculate nearest stop distance.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Start / Stop Sharing Buttons (Touch friendly min 44px) */}
        <div className="sharing-controls-right">
          {!isSharingLocation ? (
            <button className="btn btn-primary btn-touch" onClick={startRealGps}>
              <Crosshair size={15} />
              <span>Start Sharing Location</span>
            </button>
          ) : (
            <button className="btn btn-secondary btn-touch" onClick={stopLocationSharing}>
              <span>Stop Sharing</span>
            </button>
          )}

          {/* Test Presets for Indoor/Desktop Testing */}
          <select
            className="location-preset-dropdown"
            value={presetIndex}
            onChange={(e) => selectPresetLocation(Number(e.target.value))}
            aria-label="Demo Location Preset"
          >
            <option value="" disabled>Or choose demo location:</option>
            {TEST_PRESETS.map((p, idx) => (
              <option key={p.name} value={idx}>
                📍 Demo: {p.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* 3. MAIN DASHBOARD CONTENT */}
      <main className="passenger-main-view">
        {activeTab === "home" && (
          <>
            {/* Smart Departure Advisor & Boarding Stop Selector */}
            <div className="departure-advisor-panel" style={{
              background: "#0f182b",
              border: "1px solid #1e2f4d",
              borderRadius: "16px",
              padding: "20px",
              marginBottom: "20px"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Compass size={18} color="#38bdf8" />
                    <h3 style={{ margin: 0, fontSize: "17px", color: "#f8fafc" }}>
                      Smart Departure Advisor
                    </h3>
                    <span style={{ background: "rgba(56, 189, 248, 0.15)", color: "#38bdf8", padding: "2px 8px", borderRadius: "999px", fontSize: "11px", fontWeight: "700" }}>
                      OFFICE / COLLEGE TO BUS
                    </span>
                  </div>
                  <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#94a3b8" }}>
                    Select your boarding stop to see live walking distance, travel time, and exactly when to leave.
                  </p>
                </div>

                {/* Stop Selector Dropdown */}
                <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: "260px" }}>
                  <MapPin size={18} color="#10b981" />
                  <select
                    className="modal-select"
                    style={{ margin: 0, padding: "8px 12px", fontSize: "13px", fontWeight: "600", borderColor: "#10b981" }}
                    value={chosenBoardingStop?._id || ""}
                    onChange={(e) => setSelectedBoardingStopId(e.target.value)}
                    aria-label="Select Boarding Stop"
                  >
                    {stops.map((s) => {
                      const d = passengerLocation ? calculateDistanceKm(passengerLocation.latitude, passengerLocation.longitude, s.latitude, s.longitude) : null;
                      return (
                        <option key={s._id} value={s._id}>
                          🚏 {s.name} ({s.city}) {d != null ? `• ${d} km` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* Passenger Distance & Travel Time to Selected Stop */}
              {chosenBoardingStop && (
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "12px",
                  padding: "14px",
                  background: "#142036",
                  border: "1px solid #233454",
                  borderRadius: "12px",
                  marginBottom: "16px"
                }}>
                  <div>
                    <span style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>SELECTED BOARDING STOP</span>
                    <strong style={{ fontSize: "14px", color: "#38bdf8" }}>🚏 {chosenBoardingStop.name}</strong>
                    <small style={{ display: "block", color: "#64748b", fontSize: "11px" }}>{chosenBoardingStop.city}</small>
                  </div>
                  <div>
                    <span style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>DISTANCE FROM YOU</span>
                    <strong style={{ fontSize: "15px" }}>
                      {distanceToBoardingStop != null ? `${distanceToBoardingStop} km` : "Share GPS to view"}
                    </strong>
                    <small style={{ display: "block", color: "#64748b", fontSize: "11px" }}>Straight-line transit radius</small>
                  </div>
                  <div>
                    <span style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>ESTIMATED TIME TO STOP</span>
                    <strong style={{ fontSize: "15px", color: "#34d399" }}>
                      {walkMinutesToStop != null ? `🚶 ${walkMinutesToStop} min walk` : "Share GPS to view"}
                    </strong>
                    <small style={{ display: "block", color: "#64748b", fontSize: "11px" }}>
                      {driveMinutesToStop != null ? `🛵 ~${driveMinutesToStop} min bike/drive` : ""}
                    </small>
                  </div>
                </div>
              )}

              {/* Leave Now Callout Banner for Next Arriving Bus */}
              {topRecommendedBus && walkMinutesToStop != null && (
                <div style={{
                  padding: "16px 20px",
                  borderRadius: "12px",
                  background:
                    topRecommendedBus.adviceStatus === "urgent"
                      ? "linear-gradient(90deg, rgba(239, 68, 68, 0.2) 0%, rgba(245, 158, 11, 0.15) 100%)"
                      : topRecommendedBus.adviceStatus === "comfortable"
                      ? "linear-gradient(90deg, rgba(16, 185, 129, 0.15) 0%, rgba(56, 189, 248, 0.1) 100%)"
                      : "rgba(100, 116, 139, 0.15)",
                  border:
                    topRecommendedBus.adviceStatus === "urgent"
                      ? "1px solid rgba(239, 68, 68, 0.5)"
                      : topRecommendedBus.adviceStatus === "comfortable"
                      ? "1px solid rgba(16, 185, 129, 0.4)"
                      : "1px solid rgba(100, 116, 139, 0.3)",
                  marginBottom: "18px"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "8px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span style={{
                        padding: "4px 10px",
                        borderRadius: "999px",
                        fontWeight: "800",
                        fontSize: "12px",
                        background: topRecommendedBus.adviceStatus === "urgent" ? "#ef4444" : topRecommendedBus.adviceStatus === "comfortable" ? "#10b981" : "#64748b",
                        color: "#ffffff"
                      }}>
                        {topRecommendedBus.adviceStatus === "urgent"
                          ? "🚨 LEAVE NOW"
                          : topRecommendedBus.adviceStatus === "comfortable"
                          ? `⏱️ LEAVE IN ${Math.round(topRecommendedBus.buffer)} MINS`
                          : "⚠️ BUS DEPARTING"}
                      </span>
                      <strong>Bus {topRecommendedBus.busNumber} ({topRecommendedBus.busName})</strong>
                    </div>

                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedBusId(topRecommendedBus._id)}
                    >
                      Track on Radar →
                    </button>
                  </div>
                  <p style={{ margin: 0, fontSize: "13px", lineHeight: "1.5", color: "#e2e8f0" }}>
                    {topRecommendedBus.adviceText}
                  </p>
                </div>
              )}

              {/* Available Buses Serving Selected Stop */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <h4 style={{ margin: 0, fontSize: "14px", color: "#cbd5e1" }}>
                    Available Buses Serving {chosenBoardingStop?.name || "This Stop"} ({availableBusesForStop.length})
                  </h4>
                  <small style={{ color: "#94a3b8" }}>Ranked by soonest arrival</small>
                </div>

                {availableBusesForStop.length === 0 ? (
                  <p style={{ color: "#94a3b8", fontSize: "13px", margin: 0 }}>
                    No active buses currently operating through this stop. Try choosing another stop or check back shortly.
                  </p>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "12px" }}>
                    {availableBusesForStop.map((bus) => (
                      <div
                        key={bus._id}
                        onClick={() => setSelectedBusId(bus._id)}
                        style={{
                          background: selectedBusId === bus._id ? "#1b2a47" : "#141f36",
                          border: selectedBusId === bus._id ? "2px solid #38bdf8" : "1px solid #233454",
                          borderRadius: "10px",
                          padding: "14px",
                          cursor: "pointer",
                          transition: "all 0.2s ease"
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                          <span className="bus-number-badge" style={{ margin: 0 }}>{bus.busNumber}</span>
                          <span style={{
                            fontSize: "11px",
                            fontWeight: "700",
                            padding: "2px 8px",
                            borderRadius: "4px",
                            background: bus.adviceStatus === "urgent" ? "rgba(239, 68, 68, 0.2)" : "rgba(16, 185, 129, 0.2)",
                            color: bus.adviceStatus === "urgent" ? "#f87171" : "#34d399"
                          }}>
                            ETA: {bus.busEtaMins} min
                          </span>
                        </div>
                        <strong style={{ fontSize: "13px", display: "block" }}>{bus.busName}</strong>
                        <p style={{ margin: "2px 0 8px", fontSize: "11px", color: "#94a3b8" }}>
                          {bus.source} → {bus.destination}
                        </p>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #1e2f4e", paddingTop: "8px", fontSize: "11px", color: "#94a3b8" }}>
                          <span>Bus distance: <strong>{bus.busDistToStop} km</strong></span>
                          <span style={{ color: "#38bdf8", fontWeight: "600" }}>
                            {selectedBusId === bus._id ? "● Tracking" : "Tap to Track"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Map & Selected Bus Grid */}
            <div className="map-and-bus-grid">
              {/* Central Map */}
              <div className="central-map-wrapper">
                <BusMap
                  latitude={passengerLocation?.latitude ?? 16.8524}
                  longitude={passengerLocation?.longitude ?? 74.5815}
                  passengerLocation={isSharingLocation && passengerLocation ? passengerLocation : null}
                  nearestStop={nearestStop}
                  stops={stops}
                  buses={buses}
                  selectedBusId={selectedBusId}
                  onSelectBus={(id) => setSelectedBusId(id)}
                />

                <div className="map-legend-bar">
                  <span>🔵 <strong>Blue:</strong> You {isSharingLocation ? "(Live)" : "(Hidden)"}</span>
                  <span>⭐ <strong>Green:</strong> Nearest Stop</span>
                  <span>🚏 <strong>Stops:</strong> Stations</span>
                  <span>🚌 <strong>Buses:</strong> Active Fleet</span>
                </div>
              </div>

              {/* Selected Bus Information Card */}
              {selectedBus && (
                <div className="selected-bus-card">
                  <div className="bus-card-top">
                    <div>
                      <span className="bus-number-badge">{selectedBus.busNumber}</span>
                      <h3 className="bus-title">{selectedBus.busName}</h3>
                      <p className="bus-route-text">{selectedBus.source} → {selectedBus.destination}</p>
                    </div>

                    <span className={`status-pill ${selectedBus.status || "active"}`}>
                      {selectedBus.suitabilityBadge || selectedBus.status || "On Time"}
                    </span>
                  </div>

                  {/* Horizontal Route Progress Indicator */}
                  <div className="horizontal-route-progress">
                    <div className="route-point source">
                      <span className="dot" />
                      <span className="name">{selectedBus.source}</span>
                    </div>
                    <div className="route-line">
                      <div className="route-bus-marker">
                        <Bus size={14} color="#38bdf8" />
                      </div>
                    </div>
                    <div className="route-point destination">
                      <span className="dot" />
                      <span className="name">{selectedBus.destination}</span>
                    </div>
                  </div>

                  {/* Quick Metrics */}
                  <div className="bus-metrics-grid">
                    <div className="metric-box">
                      <span className="label">Live ETA</span>
                      <strong className="value text-cyan">{selectedBus.etaFormatted || "--"}</strong>
                    </div>
                    <div className="metric-box">
                      <span className="label">Distance</span>
                      <strong className="value">{selectedBus.distanceToStopKm ? `${selectedBus.distanceToStopKm} km` : "--"}</strong>
                    </div>
                    <div className="metric-box">
                      <span className="label">Speed</span>
                      <strong className="value">{selectedBus.location?.speed || 28} km/h</strong>
                    </div>
                    <div className="metric-box">
                      <span className="label">Est. Fare</span>
                      <strong className="value">₹{selectedBus.estimatedFare || 25}</strong>
                    </div>
                  </div>

                  {/* Action Buttons (Touch Friendly) */}
                  <div className="bus-actions-bar">
                    <button
                      className="btn btn-primary btn-touch"
                      onClick={() => setSelectedBusId(selectedBus._id)}
                    >
                      <MapPin size={15} /> Track Bus
                    </button>
                    <button
                      className="btn btn-secondary btn-touch"
                      onClick={() => handleSetAlert(selectedBus)}
                    >
                      <Bell size={15} /> Set Alert
                    </button>
                    <button
                      className="btn btn-secondary btn-touch"
                      onClick={() => handleGenerateTicket(selectedBus)}
                    >
                      <QrCode size={15} /> E-Ticket
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Horizontally Scrollable Row of Compact Nearby Bus Cards */}
            <section className="nearby-buses-section">
              <div className="section-header">
                <div>
                  <h3>Nearby Buses on Radar ({buses.length})</h3>
                  <p>Real-time vehicle proximity to your current boarding stop</p>
                </div>
                <button className="btn-link" onClick={() => setActiveTab("find")}>
                  View All Fleet →
                </button>
              </div>

              <div className="nearby-buses-scroll-row">
                {buses.map((bus) => {
                  const isSelected = bus._id === selectedBusId;
                  return (
                    <div
                      key={bus._id}
                      className={`compact-bus-card ${isSelected ? "selected" : ""}`}
                      onClick={() => setSelectedBusId(bus._id)}
                    >
                      <div className="compact-header">
                        <strong className="bus-no">{bus.busNumber}</strong>
                        <span className="compact-eta">⏱ {bus.etaFormatted || "Live"}</span>
                      </div>

                      <div className="compact-route">
                        {bus.source} → {bus.destination}
                      </div>

                      <div className="compact-footer">
                        <span>📏 {bus.distanceToStopKm != null ? `${bus.distanceToStopKm} km` : "Locating"}</span>
                        <span>⚡ {bus.location?.speed || 28} km/h</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* Tab 2: Fullscreen Live Map */}
        {activeTab === "map" && (
          <div className="fullscreen-map-container">
            <BusMap
              latitude={passengerLocation?.latitude ?? 16.8524}
              longitude={passengerLocation?.longitude ?? 74.5815}
              passengerLocation={isSharingLocation && passengerLocation ? passengerLocation : null}
              nearestStop={nearestStop}
              stops={stops}
              buses={buses}
              selectedBusId={selectedBusId}
              onSelectBus={(id) => setSelectedBusId(id)}
            />
          </div>
        )}

        {/* Tab 3: Find Bus View */}
        {activeTab === "find" && (
          <div className="find-bus-page">
            <div className="find-bus-header">
              <h2>Find Your Bus</h2>
              <p>Search active vehicles by number, name, source, or intermediate stop</p>

              <div className="filters-bar">
                {["all", "on_time", "approaching", "delayed"].map((f) => (
                  <button
                    key={f}
                    className={`filter-btn ${statusFilter === f ? "active" : ""}`}
                    onClick={() => setStatusFilter(f)}
                  >
                    {f.replace("_", " ").toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="bus-search-grid">
              {filteredBuses.map((b) => (
                <div key={b._id} className="find-bus-result-card">
                  <div className="card-top">
                    <div>
                      <strong>{b.busNumber}</strong>
                      <p>{b.busName}</p>
                    </div>
                    <span className="eta-chip">⏱ {b.etaFormatted || "En route"}</span>
                  </div>

                  <div className="route-row">
                    <span>{b.source}</span>
                    <ArrowRight size={14} />
                    <span>{b.destination}</span>
                  </div>

                  <div className="stops-pills">
                    {b.route?.slice(0, 4).map((s, idx) => (
                      <span key={idx} className="stop-pill">{s}</span>
                    ))}
                    {b.route?.length > 4 && <span className="stop-pill">+{b.route.length - 4} more</span>}
                  </div>

                  <div className="card-actions">
                    <button
                      className="btn btn-primary btn-sm btn-touch"
                      onClick={() => {
                        setSelectedBusId(b._id);
                        setActiveTab("home");
                      }}
                    >
                      Track on Live Map
                    </button>
                    <button
                      className="btn btn-secondary btn-sm btn-touch"
                      onClick={() => handleSetAlert(b)}
                    >
                      Set Alarm
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: My Routes & Journey Planner */}
        {activeTab === "routes" && (
          <div className="my-routes-page">
            <div className="routes-split-grid">
              {/* Commuter Pass */}
              <div className="commuter-pass-card">
                <div className="pass-header">
                  <span className="pass-chip">DIGITAL COMMUTER PASS</span>
                  <span className="pass-status-active">● Active</span>
                </div>
                <h3>{commuterPass?.passType || "Monthly All-Route Commuter Card"}</h3>
                <div className="pass-number">{commuterPass?.passNumber || "TIQ-PASS-884920"}</div>
                <div className="pass-details">
                  <div>Passenger: <strong>{userName}</strong></div>
                  <div>Valid Across: <strong>Maharashtra Transit / Sangli-Pune Division</strong></div>
                </div>
                <div className="pass-qr-mock">
                  <div className="pass-qr-box">▦</div>
                  <div>
                    <strong>Smart QR Boarding</strong>
                    <p>Show to conductor for instant contactless verification.</p>
                  </div>
                </div>
              </div>

              {/* Saved Commute Routes */}
              <div className="saved-routes-card">
                <h3>Daily Commute Tracker</h3>
                <p>Instant live incoming buses for your daily college or workplace routine:</p>
                <div className="saved-commute-item">
                  <div className="commute-direction">
                    <strong>{savedRoutes[0]?.sourceStop || "Vishrambag Circle"} ⇄ {savedRoutes[0]?.destinationStop || "Sangli CBS"}</strong>
                    <small>Frequency: Every 10–15 mins</small>
                  </div>
                  <button
                    className="btn btn-primary btn-sm btn-touch"
                    onClick={() => {
                      setSelectedBusId(buses[0]?._id);
                      setActiveTab("home");
                    }}
                  >
                    View Approaching Buses
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: Profile View */}
        {activeTab === "profile" && (
          <div className="profile-view-page">
            <h2>Passenger Profile</h2>
            <div className="profile-card">
              <div className="profile-avatar-large">
                {userName.charAt(0).toUpperCase()}
              </div>
              <h3>{userName}</h3>
              <p>{user.email || "passenger@transitiq.org"}</p>
              <div className="profile-info-rows">
                <div className="info-row">
                  <span>Account Type:</span>
                  <strong>Passenger (Commuter)</strong>
                </div>
                <div className="info-row">
                  <span>GPS Tracking:</span>
                  <strong>{isSharingLocation ? "Active & Streaming" : "Paused"}</strong>
                </div>
                <div className="info-row">
                  <span>Notification Permissions:</span>
                  <strong>Active (In-App)</strong>
                </div>
              </div>
              <button className="btn btn-secondary btn-touch" style={{ marginTop: "16px", width: "100%" }} onClick={handleLogout}>
                Log Out
              </button>
            </div>
          </div>
        )}
      </main>

      {/* 4. PASSENGER STICKY BOTTOM NAVIGATION BAR */}
      <nav className="passenger-bottom-nav">
        <button
          className={`bottom-nav-item ${activeTab === "home" ? "active" : ""}`}
          onClick={() => setActiveTab("home")}
          aria-label="Home"
        >
          <Home size={20} />
          <span>Home</span>
        </button>

        <button
          className={`bottom-nav-item ${activeTab === "map" ? "active" : ""}`}
          onClick={() => setActiveTab("map")}
          aria-label="Live Map"
        >
          <Map size={20} />
          <span>Live Map</span>
        </button>

        <button
          className={`bottom-nav-item ${activeTab === "find" ? "active" : ""}`}
          onClick={() => setActiveTab("find")}
          aria-label="Find Bus"
        >
          <Search size={20} />
          <span>Find Bus</span>
        </button>

        <button
          className={`bottom-nav-item ${activeTab === "routes" ? "active" : ""}`}
          onClick={() => setActiveTab("routes")}
          aria-label="My Routes"
        >
          <RouteIcon size={20} />
          <span>My Routes</span>
        </button>

        <button
          className={`bottom-nav-item ${activeTab === "profile" ? "active" : ""}`}
          onClick={() => setActiveTab("profile")}
          aria-label="Profile"
        >
          <User size={20} />
          <span>Profile</span>
        </button>
      </nav>

      {/* Journey Planner Modal */}
      {showJourneyPlanner && (
        <div className="modal-backdrop" onClick={() => setShowJourneyPlanner(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🧭 Journey Planner</h3>
              <button className="close-btn" onClick={() => setShowJourneyPlanner(false)}>✕</button>
            </div>

            <div className="planner-fields">
              <div>
                <label>Starting Point (Boarding Stop)</label>
                <select
                  value={journeySource}
                  onChange={(e) => setJourneySource(e.target.value)}
                  className="modal-select"
                >
                  {stops.map((s) => (
                    <option key={s._id} value={s.name}>
                      {s.name} {s._id === nearestStop?._id ? "(⭐ Nearest to you)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label>Destination Stop</label>
                <select
                  value={journeyDestination}
                  onChange={(e) => setJourneyDestination(e.target.value)}
                  className="modal-select"
                >
                  {stops.map((s) => (
                    <option key={s._id} value={s.name}>
                      {s.name} ({s.city})
                    </option>
                  ))}
                </select>
              </div>

              <button className="btn btn-primary btn-touch" style={{ width: "100%" }} onClick={handlePlanJourney}>
                Plan Journey & Find Buses
              </button>
            </div>

            {journeyResults.length > 0 && (
              <div className="planner-results">
                <h4>Matching Buses for Your Trip:</h4>
                {journeyResults.map((jb) => (
                  <div key={jb._id} className="result-item">
                    <div className="result-item-info">
                      <div className="result-item-header">
                        <strong>{jb.busNumber}</strong>
                        <span className="result-bus-name">• {jb.busName}</span>
                      </div>
                      <small>{jb.source} → {jb.destination}</small>
                      {jb.route?.length > 0 && (
                        <small style={{ color: "#38bdf8", fontSize: "11px" }}>
                          Via: {jb.route.slice(0, 3).join(" • ")}{jb.route.length > 3 ? "..." : ""}
                        </small>
                      )}
                    </div>
                    <button
                      className="btn btn-primary btn-sm btn-touch"
                      onClick={() => {
                        setSelectedBusId(jb._id);
                        setShowJourneyPlanner(false);
                        setActiveTab("home");
                      }}
                    >
                      Track This Bus
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
