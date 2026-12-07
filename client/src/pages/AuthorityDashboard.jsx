import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield,
  Bus,
  Users,
  MapPin,
  AlertTriangle,
  BarChart3,
  Plus,
  Trash2,
  Edit,
  CheckCircle2,
  XCircle,
  Activity,
  LogOut,
  Map,
  Clock,
  Layers,
  Menu,
  X,
  Bell,
  Zap,
  Search,
  Building2,
  Compass,
  RotateCcw,
  UserCheck,
  Key,
  Gauge,
  Navigation
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid
} from "recharts";
import BusMap from "../components/BusMap";
import { API_URL } from "../config";

export default function AuthorityDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview"); // overview, fleet, buses, routes, drivers, alerts, analytics
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Data States
  const [buses, setBuses] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [stops, setStops] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  // Add/Edit Bus Form Modal State
  const [showBusModal, setShowBusModal] = useState(false);
  const [editingBusId, setEditingBusId] = useState(null);
  const [busForm, setBusForm] = useState({
    busNumber: "",
    busName: "",
    source: "",
    destination: "",
    route: "",
    status: "active",
    driver: ""
  });

  // Selected bus for map centering and details
  const [selectedBusId, setSelectedBusId] = useState("");

  // Transit Stop Form & Management State
  const [showStopModal, setShowStopModal] = useState(false);
  const [editingStopId, setEditingStopId] = useState(null);
  const [stopForm, setStopForm] = useState({
    name: "",
    city: "Sangli",
    latitude: "",
    longitude: ""
  });
  const [stopFormError, setStopFormError] = useState("");
  const [stopSubmitting, setStopSubmitting] = useState(false);
  const [stopSearchQuery, setStopSearchQuery] = useState("");
  const [stopCityFilter, setStopCityFilter] = useState("all");
  const [stopActionFeedback, setStopActionFeedback] = useState(null);
  const [stopFetchError, setStopFetchError] = useState("");

  // Driver Authentication & Management State
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [driverForm, setDriverForm] = useState({
    name: "",
    email: "",
    password: "",
    assignBusId: ""
  });
  const [driverFormError, setDriverFormError] = useState("");
  const [driverSubmitting, setDriverSubmitting] = useState(false);
  const [driverSearchQuery, setDriverSearchQuery] = useState("");
  const [driverStatusFilter, setDriverStatusFilter] = useState("all");

  // Fetch all fleet data
  const loadFleetData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");

      // 1. Fetch Buses
      const busRes = await fetch(`${API_URL}/api/buses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (busRes.ok) {
        const data = await busRes.json();
        setBuses(data.buses || []);
      }

      // 2. Fetch Drivers
      const driverRes = await fetch(`${API_URL}/api/admin/drivers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (driverRes.ok) {
        const data = await driverRes.json();
        setDrivers(data.drivers || []);
      }

      // 3. Fetch Stops
      setStopFetchError("");
      const stopRes = await fetch(`${API_URL}/api/stops`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (stopRes.ok) {
        const data = await stopRes.json();
        setStops(data.stops || []);
      } else {
        const errorData = await stopRes.json().catch(() => ({}));
        setStopFetchError(errorData.message || "Failed to load transit stops from server.");
      }

      // 4. Fetch Analytics
      const analyticsRes = await fetch(`${API_URL}/api/admin/analytics`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (analyticsRes.ok) {
        const data = await analyticsRes.json();
        setAnalytics(data);
      }
    } catch (err) {
      console.error("Authority data load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFleetData();
  }, []);

  // Lock body scroll when modal is active
  useEffect(() => {
    if (showBusModal || showStopModal || showDriverModal) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [showBusModal, showStopModal, showDriverModal]);

  // Update Driver approval
  const handleDriverApproval = async (driverId, status) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/admin/drivers/${driverId}/approval`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        setStopActionFeedback({
          type: "success",
          message: status === "approved" ? "Driver authorized successfully." : "Driver authorization revoked."
        });
        setTimeout(() => setStopActionFeedback(null), 4000);
        await loadFleetData();
      }
    } catch (e) {
      console.error("Driver approval error:", e);
    }
  };

  const handleOpenCreateDriver = () => {
    setDriverForm({ name: "", email: "", password: "", assignBusId: "" });
    setDriverFormError("");
    setShowDriverModal(true);
  };

  const handleSaveDriver = async (e) => {
    e.preventDefault();
    setDriverFormError("");
    if (!driverForm.name.trim() || !driverForm.email.trim() || !driverForm.password) {
      setDriverFormError("Driver full name, email, and password are required.");
      return;
    }
    if (driverForm.password.length < 8) {
      setDriverFormError("Password must be at least 8 characters long.");
      return;
    }
    try {
      setDriverSubmitting(true);
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/admin/drivers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(driverForm)
      });
      const data = await res.json();
      if (res.ok) {
        setShowDriverModal(false);
        setDriverForm({ name: "", email: "", password: "", assignBusId: "" });
        setStopActionFeedback({
          type: "success",
          message: data.message || `Driver "${driverForm.name}" authorized successfully.`
        });
        setTimeout(() => setStopActionFeedback(null), 5000);
        await loadFleetData();
      } else {
        setDriverFormError(data.message || "Failed to create driver account.");
      }
    } catch (err) {
      console.error("Save driver error:", err);
      setDriverFormError("Network error occurred while creating driver account.");
    } finally {
      setDriverSubmitting(false);
    }
  };

  const handleDeleteDriver = async (driverId, driverName) => {
    if (!window.confirm(`Are you sure you want to permanently delete driver account "${driverName}"?`)) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/admin/drivers/${driverId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setStopActionFeedback({
          type: "success",
          message: `Driver "${driverName}" has been removed.`
        });
        setTimeout(() => setStopActionFeedback(null), 4000);
        await loadFleetData();
      } else {
        const d = await res.json();
        alert(d.message || "Failed to remove driver.");
      }
    } catch (err) {
      console.error("Delete driver error:", err);
      alert("Error deleting driver.");
    }
  };

  // 1-Click Fast Fleet Seeder
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedNotice, setSeedNotice] = useState("");

  const handleSeedFleet = async () => {
    try {
      setIsSeeding(true);
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/admin/seed-fleet`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setSeedNotice(data.message);
        await loadFleetData();
        setTimeout(() => setSeedNotice(""), 6000);
      } else {
        const d = await res.json();
        alert(d.message || "Failed to seed fleet data");
      }
    } catch (err) {
      console.error("Seed fleet error:", err);
      alert("Error seeding fleet data.");
    } finally {
      setIsSeeding(false);
    }
  };

  // Add / Edit Bus submit
  const handleSaveBus = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const routeArray = busForm.route
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        busNumber: busForm.busNumber,
        busName: busForm.busName,
        source: busForm.source,
        destination: busForm.destination,
        route: routeArray,
        status: busForm.status,
        driver: busForm.driver || null
      };

      const url = editingBusId ? `${API_URL}/api/buses/${editingBusId}` : `${API_URL}/api/buses`;
      const method = editingBusId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setShowBusModal(false);
        setEditingBusId(null);
        setBusForm({
          busNumber: "",
          busName: "",
          source: "",
          destination: "",
          route: "",
          status: "active",
          driver: ""
        });
        await loadFleetData();
      } else {
        const data = await res.json();
        alert(data.message || "Operation failed");
      }
    } catch (e) {
      console.error("Save bus error:", e);
    }
  };

  // Delete Bus
  const handleDeleteBus = async (busId) => {
    if (!window.confirm("Are you sure you want to decommission and remove this bus from the fleet?")) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/buses/${busId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        await loadFleetData();
      }
    } catch (e) {
      console.error("Delete bus error:", e);
    }
  };

  // Stop Management Handlers
  const handleOpenCreateStop = () => {
    setEditingStopId(null);
    setStopForm({
      name: "",
      city: stops.length > 0 && stops[0].city ? stops[0].city : "Sangli",
      latitude: "",
      longitude: ""
    });
    setStopFormError("");
    setShowStopModal(true);
  };

  const handleOpenEditStop = (stop) => {
    setEditingStopId(stop._id);
    setStopForm({
      name: stop.name || stop.stopName || "",
      city: stop.city || "",
      latitude: stop.latitude !== undefined && stop.latitude !== null ? String(stop.latitude) : "",
      longitude: stop.longitude !== undefined && stop.longitude !== null ? String(stop.longitude) : ""
    });
    setStopFormError("");
    setShowStopModal(true);
  };

  const handleSaveStop = async (e) => {
    e.preventDefault();
    setStopFormError("");
    const trimmedName = (stopForm.name || "").trim();
    const trimmedCity = (stopForm.city || "").trim();
    const lat = Number(stopForm.latitude);
    const lon = Number(stopForm.longitude);

    if (!trimmedName) {
      setStopFormError("Stop name is required.");
      return;
    }
    if (!trimmedCity) {
      setStopFormError("City or locality is required.");
      return;
    }
    if (stopForm.latitude === "" || isNaN(lat) || lat < -90 || lat > 90) {
      setStopFormError("Latitude must be a valid number between -90 and 90.");
      return;
    }
    if (stopForm.longitude === "" || isNaN(lon) || lon < -180 || lon > 180) {
      setStopFormError("Longitude must be a valid number between -180 and 180.");
      return;
    }

    try {
      setStopSubmitting(true);
      const token = localStorage.getItem("token");
      const url = editingStopId ? `${API_URL}/api/stops/${editingStopId}` : `${API_URL}/api/stops`;
      const method = editingStopId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: trimmedName,
          stopName: trimmedName,
          city: trimmedCity,
          latitude: lat,
          longitude: lon
        })
      });

      const data = await res.json();
      if (res.ok) {
        setShowStopModal(false);
        setEditingStopId(null);
        setStopForm({ name: "", city: "Sangli", latitude: "", longitude: "" });
        setStopActionFeedback({
          type: "success",
          message: editingStopId
            ? `Transit stop "${trimmedName}" updated successfully.`
            : `Transit stop "${trimmedName}" created successfully.`
        });
        setTimeout(() => setStopActionFeedback(null), 5000);
        await loadFleetData();
      } else {
        setStopFormError(data.message || "Failed to save transit stop.");
      }
    } catch (err) {
      console.error("Save stop error:", err);
      setStopFormError("Network error occurred while saving stop.");
    } finally {
      setStopSubmitting(false);
    }
  };

  const handleDeleteStop = async (stop) => {
    const stopDisplayName = stop.name || stop.stopName || "this stop";
    if (!window.confirm(`Are you sure you want to permanently delete transit stop "${stopDisplayName}"?`)) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/stops/${stop._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        setStopActionFeedback({
          type: "success",
          message: `Transit stop "${stopDisplayName}" has been deleted.`
        });
        setTimeout(() => setStopActionFeedback(null), 5000);
        await loadFleetData();
      } else {
        const data = await res.json();
        alert(data.message || "Failed to delete transit stop.");
      }
    } catch (err) {
      console.error("Delete stop error:", err);
      alert("Network error occurred while deleting stop.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const kpis = analytics?.kpis || {
    totalBuses: buses.length,
    activeBuses: buses.filter((b) => b.status === "active").length,
    delayedBuses: buses.filter((b) => b.status === "delayed").length,
    offlineBuses: buses.filter((b) => b.status === "inactive").length,
    totalDrivers: drivers.length,
    activeDrivers: drivers.filter((d) => d.approvalStatus === "approved").length,
    totalStops: stops.length,
    activeAlerts: 2
  };

  const uniqueCitiesList = Array.from(
    new Set(stops.map((s) => s.city?.trim()).filter(Boolean))
  ).sort();

  const filteredStops = stops.filter((stop) => {
    const name = (stop.name || stop.stopName || "").toLowerCase();
    const city = (stop.city || "").toLowerCase();
    const query = stopSearchQuery.trim().toLowerCase();
    const matchesQuery = !query || name.includes(query) || city.includes(query);
    const matchesCity = stopCityFilter === "all" || city === stopCityFilter.toLowerCase();
    return matchesQuery && matchesCity;
  });

  const filteredDrivers = drivers.filter((d) => {
    const q = driverSearchQuery.trim().toLowerCase();
    const matchesQuery = !q || (d.name || "").toLowerCase().includes(q) || (d.email || "").toLowerCase().includes(q);
    const matchesStatus = driverStatusFilter === "all" || d.approvalStatus === driverStatusFilter;
    return matchesQuery && matchesStatus;
  });

  return (
    <div className="authority-layout">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div className="authority-mobile-backdrop" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Sidebar Navigation */}
      <aside className={`authority-sidebar ${mobileMenuOpen ? "mobile-open" : ""}`}>
        <div className="authority-brand">
          <div className="brand-icon">
            <Shield size={22} color="#ffffff" />
          </div>
          <div>
            <h2>TransitIQ</h2>
            <p>AUTHORITY FLEET CONTROL</p>
          </div>
          <button
            className="mobile-close-btn mobile-only"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close Menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="authority-nav">
          <button
            className={`nav-btn ${activeTab === "overview" ? "active" : ""}`}
            onClick={() => { setActiveTab("overview"); setMobileMenuOpen(false); }}
          >
            <Activity size={18} />
            <span>Overview</span>
          </button>

          <button
            className={`nav-btn ${activeTab === "fleet" ? "active" : ""}`}
            onClick={() => { setActiveTab("fleet"); setMobileMenuOpen(false); }}
          >
            <Map size={18} />
            <span>Live Fleet Radar</span>
          </button>

          <button
            className={`nav-btn ${activeTab === "buses" ? "active" : ""}`}
            onClick={() => { setActiveTab("buses"); setMobileMenuOpen(false); }}
          >
            <Bus size={18} />
            <span>Bus Fleet ({buses.length})</span>
          </button>

          <button
            className={`nav-btn ${activeTab === "routes" ? "active" : ""}`}
            onClick={() => { setActiveTab("routes"); setMobileMenuOpen(false); }}
          >
            <Layers size={18} />
            <span>Routes & Stops ({stops.length})</span>
          </button>

          <button
            className={`nav-btn ${activeTab === "drivers" ? "active" : ""}`}
            onClick={() => { setActiveTab("drivers"); setMobileMenuOpen(false); }}
          >
            <Users size={18} />
            <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
              <span>Drivers ({drivers.length})</span>
              {drivers.filter((d) => d.approvalStatus === "pending").length > 0 && (
                <span style={{ background: "#f59e0b", color: "#000", padding: "1px 6px", borderRadius: "999px", fontSize: "10px", fontWeight: "800" }}>
                  {drivers.filter((d) => d.approvalStatus === "pending").length} Pending
                </span>
              )}
            </span>
          </button>

          <button
            className={`nav-btn ${activeTab === "alerts" ? "active" : ""}`}
            onClick={() => { setActiveTab("alerts"); setMobileMenuOpen(false); }}
          >
            <AlertTriangle size={18} />
            <span>Alerts & Delays</span>
          </button>

          <button
            className={`nav-btn ${activeTab === "analytics" ? "active" : ""}`}
            onClick={() => { setActiveTab("analytics"); setMobileMenuOpen(false); }}
          >
            <BarChart3 size={18} />
            <span>Fleet Analytics</span>
          </button>
        </nav>

        <div className="authority-sidebar-footer">
          <button className="btn-logout" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Exit Command</span>
          </button>
        </div>
      </aside>

      {/* Main View Area */}
      <main className="authority-main-content">
        <header className="authority-header">
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              className="btn-hamburger mobile-only"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <div>
              <h1>Transport Authority Command</h1>
              <p>Maharashtra Public Transport Operations & Live Fleet Management</p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <button
              className="btn btn-primary btn-sm"
              onClick={handleSeedFleet}
              disabled={isSeeding}
              title="Instantly import 10 Maharashtra stops and 4 buses"
            >
              <Zap size={14} /> {isSeeding ? "Seeding..." : "⚡ 1-Click Fleet Seeder"}
            </button>
            <span className="live-status-pill">● FLEET TELEMETRY CONNECTED</span>
            <button className="btn btn-secondary btn-sm" onClick={loadFleetData}>
              ↻ Refresh
            </button>
          </div>
        </header>

        {/* Pending Driver Registration Notification Banner */}
        {drivers.filter((d) => d.approvalStatus === "pending").length > 0 && (
          <div style={{
            background: "linear-gradient(90deg, rgba(245, 158, 11, 0.15) 0%, rgba(245, 158, 11, 0.05) 100%)",
            border: "1px solid rgba(245, 158, 11, 0.4)",
            borderRadius: "12px",
            padding: "14px 18px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <Bell size={22} color="#fbbf24" />
              <div>
                <strong style={{ color: "#fbbf24", fontSize: "14px" }}>
                  🚨 Driver Authorization Alert: {drivers.filter((d) => d.approvalStatus === "pending").length} new driver registration(s) pending approval!
                </strong>
                <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#cbd5e1" }}>
                  Pending: {drivers.filter((d) => d.approvalStatus === "pending").map((d) => `${d.name} (${d.email})`).join(", ")}. Review and grant GPS telemetry broadcast permissions.
                </p>
              </div>
            </div>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setActiveTab("drivers")}
            >
              Review & Authorize ({drivers.filter((d) => d.approvalStatus === "pending").length})
            </button>
          </div>
        )}

        {/* Fleet Seeding Success Banner */}
        {seedNotice && (
          <div style={{
            background: "rgba(16, 185, 129, 0.15)",
            border: "1px solid rgba(16, 185, 129, 0.35)",
            borderRadius: "10px",
            padding: "12px 18px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            color: "#34d399",
            fontSize: "13px"
          }}>
            <CheckCircle2 size={16} />
            <strong>{seedNotice}</strong>
          </div>
        )}

        {/* Tab 1: Overview Dashboard */}
        {activeTab === "overview" && (
          <div className="overview-page">
            {/* KPI Cards */}
            <div className="kpi-grid">
              <div className="kpi-card">
                <span className="label">Total Fleet Buses</span>
                <strong className="value">{kpis.totalBuses}</strong>
                <small className="desc">Registered transit units</small>
              </div>

              <div className="kpi-card">
                <span className="label">Active on Routes</span>
                <strong className="value text-green">{kpis.activeBuses}</strong>
                <small className="desc">Live telemetry stream active</small>
              </div>

              <div className="kpi-card">
                <span className="label">Delayed Services</span>
                <strong className="value text-yellow">{kpis.delayedBuses}</strong>
                <small className="desc">Noticeable schedule lag</small>
              </div>

              <div className="kpi-card">
                <span className="label">Authorized Drivers</span>
                <strong className="value">{kpis.activeDrivers} / {kpis.totalDrivers}</strong>
                <small className="desc">Approved driver personnel</small>
              </div>

              <div className="kpi-card">
                <span className="label">Transit Stops</span>
                <strong className="value">{kpis.totalStops}</strong>
                <small className="desc">Active geo-fenced stops</small>
              </div>

              <div className="kpi-card">
                <span className="label">Pending Alerts</span>
                <strong className="value text-cyan">{kpis.activeAlerts}</strong>
                <small className="desc">Incident warnings</small>
              </div>
            </div>

            {/* Quick Fleet Map Snapshot */}
            <div className="panel" style={{ marginTop: "24px" }}>
              <div className="panel-header">
                <div>
                  <h2>Live Fleet Spatial Distribution</h2>
                  <p>All active buses across Sangli, Miraj, and Western Maharashtra corridors</p>
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => setActiveTab("fleet")}>
                  Full Map Command →
                </button>
              </div>

              <div style={{ height: "420px", borderRadius: "10px", overflow: "hidden" }}>
                <BusMap
                  latitude={16.8524}
                  longitude={74.5815}
                  stops={stops}
                  buses={buses}
                  selectedBusId={selectedBusId}
                  onSelectBus={setSelectedBusId}
                />
              </div>
            </div>

            {/* Active Fleet Buses on Routes with Details */}
            <div className="panel" style={{ marginTop: "24px" }} id="active-buses-section">
              <div className="panel-header" style={{ flexWrap: "wrap", gap: "10px" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <Bus size={22} color="#38bdf8" />
                    <h2>Active Fleet Buses on Routes ({buses.filter((b) => b.status === "active" || b.status === "delayed").length})</h2>
                  </div>
                  <p>Real-time vehicle telemetry, live route corridors, speeds, and driver assignments</p>
                </div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => setActiveTab("buses")}>
                    Manage Fleet Buses →
                  </button>
                </div>
              </div>

              {buses.length === 0 ? (
                <div className="stops-empty-state">
                  <Bus size={36} color="#64748b" />
                  <h3>No Buses in Fleet</h3>
                  <p>Click "Add New Bus" or use the 1-Click Fleet Seeder to register transit vehicles.</p>
                </div>
              ) : (
                <div className="active-buses-grid">
                  {buses
                    .filter((b) => b.status === "active" || b.status === "delayed")
                    .map((bus) => {
                      const isSelected = bus._id === selectedBusId;
                      const hasLoc = bus.location && bus.location.latitude != null;
                      return (
                        <div
                          key={bus._id}
                          className={`active-bus-card ${isSelected ? "selected" : ""} ${bus.status}`}
                          onClick={() => setSelectedBusId(bus._id)}
                        >
                          <div className="active-bus-header">
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                <span className="bus-emoji">🚌</span>
                                <strong className="bus-number">{bus.busNumber}</strong>
                              </div>
                              <span className="bus-service-name">{bus.busName}</span>
                            </div>
                            <span className={`status-pill ${bus.status}`}>
                              {bus.status?.toUpperCase()}
                            </span>
                          </div>

                          <div className="active-bus-route">
                            <div className="route-origin-dest">
                              <span className="route-origin">{bus.source}</span>
                              <span className="route-arrow">➔</span>
                              <span className="route-dest">{bus.destination}</span>
                            </div>
                            {bus.route && bus.route.length > 0 && (
                              <div className="route-stops-trail">
                                {bus.route.map((st, i) => (
                                  <span key={i} className="stop-chip">{st}</span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="active-bus-telemetry">
                            <div className="telemetry-item">
                              <Gauge size={14} color="#38bdf8" />
                              <span>Speed: <strong>{bus.location?.speed || 0} km/h</strong></span>
                            </div>
                            <div className="telemetry-item">
                              <Compass size={14} color="#f59e0b" />
                              <span>Heading: <strong>{bus.location?.heading || 0}°</strong></span>
                            </div>
                            <div className="telemetry-item">
                              <Users size={14} color="#a855f7" />
                              <span>Driver: <strong>{bus.driver?.name || "Unassigned"}</strong></span>
                            </div>
                            <div className="telemetry-item">
                              <MapPin size={14} color="#10b981" />
                              <span>GPS: <strong>{hasLoc ? `${Number(bus.location.latitude).toFixed(4)}, ${Number(bus.location.longitude).toFixed(4)}` : "Acquiring"}</strong></span>
                            </div>
                          </div>

                          <div className="active-bus-footer">
                            <button
                              className={`btn btn-sm ${isSelected ? "btn-primary" : "btn-secondary"}`}
                              style={{ width: "100%" }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedBusId(bus._id);
                                const mapEl = document.querySelector(".bus-map-container");
                                if (mapEl) mapEl.scrollIntoView({ behavior: "smooth", block: "center" });
                              }}
                            >
                              <Navigation size={14} /> {isSelected ? "Tracking on Map" : "Locate & Track on Map"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Live Fleet Full Radar */}
        {activeTab === "fleet" && (
          <div className="panel" style={{ height: "calc(100vh - 140px)" }}>
            <div className="panel-header">
              <div>
                <h2>Real-Time Fleet Command Map</h2>
                <p>Tracking all {buses.length} registered vehicles with speed, heading, and status</p>
              </div>
            </div>

            <div style={{ height: "calc(100% - 60px)", borderRadius: "10px", overflow: "hidden" }}>
              <BusMap
                latitude={16.8524}
                longitude={74.5815}
                stops={stops}
                buses={buses}
                selectedBusId={selectedBusId}
                onSelectBus={setSelectedBusId}
              />
            </div>
          </div>
        )}

        {/* Tab 3: Bus Management CRUD */}
        {activeTab === "buses" && (
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>Bus Fleet Inventory & Routing</h2>
                <p>Manage vehicles, assign authorized drivers, and update route sequences</p>
              </div>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setEditingBusId(null);
                  setBusForm({
                    busNumber: "",
                    busName: "",
                    source: "",
                    destination: "",
                    route: "",
                    status: "active",
                    driver: ""
                  });
                  setShowBusModal(true);
                }}
              >
                <Plus size={16} /> Add New Bus
              </button>
            </div>

            <table className="bus-table">
              <thead>
                <tr>
                  <th>Bus Number & Model</th>
                  <th>Route (Origin → Destination)</th>
                  <th>Intermediate Stops</th>
                  <th>Assigned Driver</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {buses.map((bus) => (
                  <tr key={bus._id}>
                    <td>
                      <strong>{bus.busNumber}</strong>
                      <br />
                      <small style={{ color: "#94a3b8" }}>{bus.busName}</small>
                    </td>
                    <td>{bus.source} → {bus.destination}</td>
                    <td>
                      <small style={{ color: "#38bdf8" }}>
                        {bus.route?.length ? bus.route.join(" • ") : "Direct"}
                      </small>
                    </td>
                    <td>{bus.driver?.name || "Unassigned"}</td>
                    <td>
                      <span className={`status-pill ${bus.status}`}>
                        {bus.status?.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          className="btn-icon"
                          title="Edit Bus"
                          onClick={() => {
                            setEditingBusId(bus._id);
                            setBusForm({
                              busNumber: bus.busNumber,
                              busName: bus.busName,
                              source: bus.source,
                              destination: bus.destination,
                              route: (bus.route || []).join(", "),
                              status: bus.status || "active",
                              driver: bus.driver?._id || bus.driver || ""
                            });
                            setShowBusModal(true);
                          }}
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          className="btn-icon text-red"
                          title="Decommission Bus"
                          onClick={() => handleDeleteBus(bus._id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 4: Routes & Stops */}
        {activeTab === "routes" && (
          <div className="panel stop-management-panel">
            {/* Header */}
            <div className="panel-header stop-panel-header">
              <div>
                <h2>Transit Stops & Geo-Coordinates</h2>
                <p>Configured passenger boarding points across the municipal transit region</p>
              </div>
              <button className="btn btn-primary" onClick={handleOpenCreateStop}>
                <Plus size={16} /> Create Stop
              </button>
            </div>

            {/* Action Feedback Banner */}
            {stopActionFeedback && (
              <div className={`stop-feedback-banner ${stopActionFeedback.type}`}>
                <CheckCircle2 size={18} />
                <span>{stopActionFeedback.message}</span>
              </div>
            )}

            {/* Stop Fetch Error Banner */}
            {stopFetchError && (
              <div className="stop-feedback-banner error">
                <AlertTriangle size={18} />
                <span>{stopFetchError}</span>
                <button className="btn btn-secondary btn-sm" onClick={loadFleetData}>
                  Retry
                </button>
              </div>
            )}

            {/* Summary KPI Cards Calculated From Actual API Data */}
            <div className="stop-kpi-grid">
              <div className="stop-kpi-card">
                <div className="stop-kpi-icon-wrap" style={{ background: "rgba(56, 189, 248, 0.12)", color: "#38bdf8" }}>
                  <MapPin size={22} />
                </div>
                <div className="stop-kpi-content">
                  <span className="stop-kpi-label">Total Stops</span>
                  <strong className="stop-kpi-value">{stops.length}</strong>
                  <span className="stop-kpi-desc">Registered boarding locations</span>
                </div>
              </div>

              <div className="stop-kpi-card">
                <div className="stop-kpi-icon-wrap" style={{ background: "rgba(16, 185, 129, 0.12)", color: "#10b981" }}>
                  <Building2 size={22} />
                </div>
                <div className="stop-kpi-content">
                  <span className="stop-kpi-label">Unique Cities / Localities</span>
                  <strong className="stop-kpi-value text-green">{uniqueCitiesList.length}</strong>
                  <span className="stop-kpi-desc">
                    {uniqueCitiesList.length > 0
                      ? uniqueCitiesList.slice(0, 3).join(", ") + (uniqueCitiesList.length > 3 ? "..." : "")
                      : "No active cities"}
                  </span>
                </div>
              </div>

              <div className="stop-kpi-card">
                <div className="stop-kpi-icon-wrap" style={{ background: "rgba(245, 158, 11, 0.12)", color: "#f59e0b" }}>
                  <Compass size={22} />
                </div>
                <div className="stop-kpi-content">
                  <span className="stop-kpi-label">Coordinate Validation</span>
                  <strong className="stop-kpi-value text-yellow">
                    {stops.length > 0 ? "100% Geo-Fenced" : "Awaiting Data"}
                  </strong>
                  <span className="stop-kpi-desc">Lat [-90, 90] & Lon [-180, 180]</span>
                </div>
              </div>

              <div className="stop-kpi-card">
                <div className="stop-kpi-icon-wrap" style={{ background: "rgba(168, 85, 247, 0.12)", color: "#c084fc" }}>
                  <Search size={22} />
                </div>
                <div className="stop-kpi-content">
                  <span className="stop-kpi-label">Matching Query</span>
                  <strong className="stop-kpi-value" style={{ color: "#c084fc" }}>
                    {filteredStops.length} / {stops.length}
                  </strong>
                  <span className="stop-kpi-desc">Visible stops meeting filter</span>
                </div>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="stop-search-toolbar">
              <div className="stop-search-input-wrap">
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  placeholder="Search by stop name or city/locality..."
                  value={stopSearchQuery}
                  onChange={(e) => setStopSearchQuery(e.target.value)}
                  className="stop-search-input"
                />
                {stopSearchQuery && (
                  <button
                    className="clear-search-btn"
                    onClick={() => setStopSearchQuery("")}
                    title="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="stop-filter-controls">
                <select
                  value={stopCityFilter}
                  onChange={(e) => setStopCityFilter(e.target.value)}
                  className="stop-city-select"
                >
                  <option value="all">All Cities ({stops.length})</option>
                  {uniqueCitiesList.map((city) => (
                    <option key={city} value={city}>
                      {city} ({stops.filter((s) => s.city?.trim() === city).length})
                    </option>
                  ))}
                </select>

                {(stopSearchQuery || stopCityFilter !== "all") && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setStopSearchQuery("");
                      setStopCityFilter("all");
                    }}
                  >
                    <RotateCcw size={14} /> Reset
                  </button>
                )}
              </div>
            </div>

            {/* Content States: Loading, Empty, or Table */}
            {loading ? (
              <div className="stops-loading-state">
                <div className="loading-spinner"></div>
                <p>Loading transit stops & geo-coordinates from database...</p>
              </div>
            ) : stops.length === 0 ? (
              <div className="stops-empty-state">
                <div className="empty-icon-wrap">
                  <MapPin size={36} color="#64748b" />
                </div>
                <h3>No Transit Stops Configured</h3>
                <p>
                  No bus stops have been defined in the MongoDB database yet. You can create your first stop or load Maharashtra routes using the 1-Click Fleet Seeder.
                </p>
                <div style={{ display: "flex", gap: "10px", justifyContent: "center", marginTop: "14px", flexWrap: "wrap" }}>
                  <button className="btn btn-primary" onClick={handleOpenCreateStop}>
                    <Plus size={16} /> Create First Stop
                  </button>
                  <button className="btn btn-secondary" onClick={handleSeedFleet} disabled={isSeeding}>
                    <Zap size={14} /> ⚡ 1-Click Fleet Seeder
                  </button>
                </div>
              </div>
            ) : filteredStops.length === 0 ? (
              <div className="stops-empty-state">
                <div className="empty-icon-wrap">
                  <Search size={36} color="#64748b" />
                </div>
                <h3>No Matching Stops Found</h3>
                <p>
                  No transit stops match your current filter:{" "}
                  <strong>
                    {stopSearchQuery ? `"${stopSearchQuery}"` : ""}
                    {stopSearchQuery && stopCityFilter !== "all" ? " in " : ""}
                    {stopCityFilter !== "all" ? `city "${stopCityFilter}"` : ""}
                  </strong>
                  .
                </p>
                <button
                  className="btn btn-secondary"
                  style={{ marginTop: "12px" }}
                  onClick={() => {
                    setStopSearchQuery("");
                    setStopCityFilter("all");
                  }}
                >
                  <RotateCcw size={14} /> Clear Search & Filters
                </button>
              </div>
            ) : (
              <>
                {/* Desktop Table View */}
                <div className="table-wrapper stops-table-container">
                  <table className="bus-table stops-table">
                    <thead>
                      <tr>
                        <th style={{ width: "45px" }}>#</th>
                        <th>Stop Name</th>
                        <th>City / Locality</th>
                        <th>Latitude</th>
                        <th>Longitude</th>
                        <th style={{ width: "110px", textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStops.map((stop, index) => {
                        const stopDisplayName = stop.name || stop.stopName || "Unnamed Stop";
                        return (
                          <tr key={stop._id || index}>
                            <td style={{ color: "#64748b", fontWeight: 600 }}>{index + 1}</td>
                            <td>
                              <div className="stop-name-cell">
                                <span className="stop-pin-icon">🚏</span>
                                <div>
                                  <strong className="stop-display-name">{stopDisplayName}</strong>
                                  {stop._id && (
                                    <small className="stop-id-tag">ID: {stop._id.slice(-6)}</small>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className="city-locality-badge">{stop.city || "Unspecified"}</span>
                            </td>
                            <td>
                              <code className="coord-code">
                                {typeof stop.latitude === "number" ? stop.latitude.toFixed(4) : stop.latitude}
                              </code>
                            </td>
                            <td>
                              <code className="coord-code">
                                {typeof stop.longitude === "number" ? stop.longitude.toFixed(4) : stop.longitude}
                              </code>
                            </td>
                            <td>
                              <div className="stop-actions-wrap">
                                <button
                                  className="btn-icon"
                                  title={`Edit ${stopDisplayName}`}
                                  onClick={() => handleOpenEditStop(stop)}
                                  aria-label={`Edit ${stopDisplayName}`}
                                >
                                  <Edit size={16} />
                                </button>
                                <button
                                  className="btn-icon text-red"
                                  title={`Delete ${stopDisplayName}`}
                                  onClick={() => handleDeleteStop(stop)}
                                  aria-label={`Delete ${stopDisplayName}`}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards View (Visible on mobile <= 768px) */}
                <div className="stops-mobile-card-list">
                  {filteredStops.map((stop, index) => {
                    const stopDisplayName = stop.name || stop.stopName || "Unnamed Stop";
                    return (
                      <div key={stop._id || index} className="stop-mobile-card">
                        <div className="stop-mobile-card-header">
                          <div className="stop-mobile-title">
                            <span className="stop-pin-icon">🚏</span>
                            <div>
                              <strong>{stopDisplayName}</strong>
                              <span className="city-locality-badge">{stop.city || "Unspecified"}</span>
                            </div>
                          </div>
                          <span className="stop-mobile-index">#{index + 1}</span>
                        </div>

                        <div className="stop-mobile-coords">
                          <div className="coord-item">
                            <span className="coord-label">Latitude:</span>
                            <code className="coord-code">
                              {typeof stop.latitude === "number" ? stop.latitude.toFixed(4) : stop.latitude}
                            </code>
                          </div>
                          <div className="coord-item">
                            <span className="coord-label">Longitude:</span>
                            <code className="coord-code">
                              {typeof stop.longitude === "number" ? stop.longitude.toFixed(4) : stop.longitude}
                            </code>
                          </div>
                        </div>

                        <div className="stop-mobile-actions">
                          <button
                            className="btn btn-secondary btn-sm stop-mobile-btn"
                            onClick={() => handleOpenEditStop(stop)}
                          >
                            <Edit size={15} /> Edit
                          </button>
                          <button
                            className="btn btn-secondary btn-sm stop-mobile-btn text-red"
                            onClick={() => handleDeleteStop(stop)}
                          >
                            <Trash2 size={15} /> Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 5: Drivers Management */}
        {activeTab === "drivers" && (
          <div className="panel driver-management-panel">
            {/* Header */}
            <div className="panel-header stop-panel-header">
              <div>
                <h2>Driver Authorization & Authentication Command</h2>
                <p>Manage driver accounts, review mobile registrations, and grant GPS telemetry credentials</p>
              </div>
              <button className="btn btn-primary" onClick={handleOpenCreateDriver}>
                <Plus size={16} /> Authorize New Driver
              </button>
            </div>

            {/* Action Feedback Banner */}
            {stopActionFeedback && (
              <div className={`stop-feedback-banner ${stopActionFeedback.type}`}>
                <CheckCircle2 size={18} />
                <span>{stopActionFeedback.message}</span>
              </div>
            )}

            {/* Driver Summary KPI Cards */}
            <div className="stop-kpi-grid">
              <div className="stop-kpi-card">
                <div className="stop-kpi-icon-wrap" style={{ background: "rgba(56, 189, 248, 0.12)", color: "#38bdf8" }}>
                  <Users size={22} />
                </div>
                <div className="stop-kpi-content">
                  <span className="stop-kpi-label">Total Registered</span>
                  <strong className="stop-kpi-value">{drivers.length}</strong>
                  <span className="stop-kpi-desc">Total driver profiles in database</span>
                </div>
              </div>

              <div className="stop-kpi-card">
                <div className="stop-kpi-icon-wrap" style={{ background: "rgba(16, 185, 129, 0.12)", color: "#10b981" }}>
                  <UserCheck size={22} />
                </div>
                <div className="stop-kpi-content">
                  <span className="stop-kpi-label">Authorized Personnel</span>
                  <strong className="stop-kpi-value text-green">
                    {drivers.filter((d) => d.approvalStatus === "approved").length}
                  </strong>
                  <span className="stop-kpi-desc">Granted live GPS broadcasting access</span>
                </div>
              </div>

              <div className="stop-kpi-card">
                <div className="stop-kpi-icon-wrap" style={{ background: "rgba(245, 158, 11, 0.12)", color: "#f59e0b" }}>
                  <Bell size={22} />
                </div>
                <div className="stop-kpi-content">
                  <span className="stop-kpi-label">Pending Approval</span>
                  <strong className="stop-kpi-value text-yellow">
                    {drivers.filter((d) => d.approvalStatus === "pending").length}
                  </strong>
                  <span className="stop-kpi-desc">Awaiting authority verification</span>
                </div>
              </div>

              <div className="stop-kpi-card">
                <div className="stop-kpi-icon-wrap" style={{ background: "rgba(239, 68, 68, 0.12)", color: "#ef4444" }}>
                  <XCircle size={22} />
                </div>
                <div className="stop-kpi-content">
                  <span className="stop-kpi-label">Access Revoked</span>
                  <strong className="stop-kpi-value" style={{ color: "#ef4444" }}>
                    {drivers.filter((d) => d.approvalStatus === "rejected").length}
                  </strong>
                  <span className="stop-kpi-desc">De-authorized drivers</span>
                </div>
              </div>
            </div>

            {/* Pending Driver Review Cards */}
            {drivers.filter((d) => d.approvalStatus === "pending").length > 0 && (
              <div style={{
                background: "rgba(245, 158, 11, 0.08)",
                border: "1px solid rgba(245, 158, 11, 0.35)",
                borderRadius: "12px",
                padding: "18px",
                marginBottom: "24px"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                  <Bell size={18} color="#fbbf24" />
                  <h3 style={{ margin: 0, color: "#fbbf24", fontSize: "16px" }}>
                    Pending Driver Registrations Requiring Authorization ({drivers.filter((d) => d.approvalStatus === "pending").length})
                  </h3>
                </div>
                <p style={{ margin: "0 0 14px", fontSize: "13px", color: "#94a3b8" }}>
                  These drivers registered on the mobile web app and cannot broadcast bus GPS coordinates until authorized by the Transport Authority.
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "14px" }}>
                  {drivers
                    .filter((d) => d.approvalStatus === "pending")
                    .map((d) => (
                      <div
                        key={d._id}
                        style={{
                          background: "#141f36",
                          border: "1px solid #233454",
                          borderRadius: "10px",
                          padding: "16px"
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "6px" }}>
                          <strong style={{ fontSize: "15px" }}>{d.name}</strong>
                          <span className="status-pill delayed" style={{ fontSize: "10px" }}>PENDING</span>
                        </div>
                        <p style={{ margin: "0 0 14px", fontSize: "12px", color: "#94a3b8" }}>{d.email}</p>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            className="btn btn-primary btn-sm"
                            style={{ flex: 1 }}
                            onClick={() => handleDriverApproval(d._id, "approved")}
                          >
                            <CheckCircle2 size={14} /> Authorize Driver
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleDriverApproval(d._id, "rejected")}
                          >
                            <XCircle size={14} /> Reject
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Search and Status Filters */}
            <div className="stop-search-toolbar">
              <div className="stop-search-input-wrap">
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  placeholder="Filter by driver name or email..."
                  value={driverSearchQuery}
                  onChange={(e) => setDriverSearchQuery(e.target.value)}
                  className="stop-search-input"
                />
                {driverSearchQuery && (
                  <button
                    className="clear-search-btn"
                    onClick={() => setDriverSearchQuery("")}
                    title="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="stop-filter-controls">
                <select
                  value={driverStatusFilter}
                  onChange={(e) => setDriverStatusFilter(e.target.value)}
                  className="stop-city-select"
                >
                  <option value="all">All Statuses ({drivers.length})</option>
                  <option value="approved">Authorized ({drivers.filter((d) => d.approvalStatus === "approved").length})</option>
                  <option value="pending">Pending ({drivers.filter((d) => d.approvalStatus === "pending").length})</option>
                  <option value="rejected">Revoked ({drivers.filter((d) => d.approvalStatus === "rejected").length})</option>
                </select>

                {(driverSearchQuery || driverStatusFilter !== "all") && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setDriverSearchQuery("");
                      setDriverStatusFilter("all");
                    }}
                  >
                    <RotateCcw size={14} /> Reset
                  </button>
                )}
              </div>
            </div>

            {/* Drivers Table */}
            <div className="table-wrapper">
              <table className="bus-table">
                <thead>
                  <tr>
                    <th>Driver Personnel</th>
                    <th>Mobile Login Email</th>
                    <th>Assigned Vehicle</th>
                    <th>Telemetry Authorization Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDrivers.map((d) => {
                    const assignedBus = buses.find(
                      (b) => b.driver?._id === d._id || b.driver === d._id
                    );
                    const isApproved = d.approvalStatus === "approved";
                    const isPending = d.approvalStatus === "pending";
                    const isRejected = d.approvalStatus === "rejected";

                    return (
                      <tr key={d._id}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <div style={{
                              width: "34px",
                              height: "34px",
                              borderRadius: "50%",
                              background: isApproved ? "rgba(16, 185, 129, 0.2)" : "rgba(245, 158, 11, 0.2)",
                              color: isApproved ? "#34d399" : "#fbbf24",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: 700,
                              fontSize: "14px"
                            }}>
                              {d.name ? d.name[0].toUpperCase() : "D"}
                            </div>
                            <div>
                              <strong>{d.name}</strong>
                              <br />
                              <small style={{ color: "#64748b" }}>ID: {d._id.slice(-6)}</small>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span style={{ fontFamily: "monospace", fontSize: "12px", color: "#cbd5e1" }}>{d.email}</span>
                        </td>
                        <td>
                          {assignedBus ? (
                            <span style={{ color: "#38bdf8", fontWeight: 600 }}>
                              🚌 {assignedBus.busNumber} — {assignedBus.busName}
                            </span>
                          ) : (
                            <span style={{ color: "#64748b", fontStyle: "italic" }}>Unassigned</span>
                          )}
                        </td>
                        <td>
                          {isApproved && (
                            <span className="status-pill active" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                              <CheckCircle2 size={12} /> AUTHORIZED
                            </span>
                          )}
                          {isPending && (
                            <span className="status-pill delayed" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                              <Bell size={12} /> PENDING APPROVAL
                            </span>
                          )}
                          {isRejected && (
                            <span className="status-pill inactive" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                              <XCircle size={12} /> REVOKED
                            </span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                            {!isApproved && (
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => handleDriverApproval(d._id, "approved")}
                                title="Grant GPS Telemetry Permission"
                              >
                                <CheckCircle2 size={14} /> Authorize
                              </button>
                            )}
                            {isApproved && (
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleDriverApproval(d._id, "rejected")}
                                title="Revoke GPS Telemetry Permission"
                              >
                                <XCircle size={14} /> Revoke
                              </button>
                            )}
                            <button
                              className="btn-icon text-red"
                              title={`Delete ${d.name}`}
                              onClick={() => handleDeleteDriver(d._id, d.name)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 6: Alerts & Incidents */}
        {activeTab === "alerts" && (
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>Alerts & Incidents Command</h2>
                <p>Real-time vehicle delay logs, stale telemetry flags, and route notices</p>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "14px" }}>
              <div className="incident-card warning">
                <AlertTriangle size={20} color="#f59e0b" />
                <div style={{ flex: 1 }}>
                  <strong>Schedule Delay Notice: Bus MH12EF4433 (Pune Intercity)</strong>
                  <p>Vehicle experienced moderate traffic delay on Highway 48 near Satara. Current estimated delay: 8 mins.</p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => alert("Notice acknowledged.")}>
                  Acknowledge
                </button>
              </div>

              <div className="incident-card info">
                <Activity size={20} color="#38bdf8" />
                <div style={{ flex: 1 }}>
                  <strong>High Commuter Density: Vishrambag Circle</strong>
                  <p>Peak morning college ridership detected between 08:30 and 10:00. Extra shuttle suggested.</p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => alert("Shuttle request logged.")}>
                  Deploy Shuttles
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 7: Fleet Analytics (Recharts) */}
        {activeTab === "analytics" && (
          <div className="analytics-container">
            <div className="charts-grid">
              {/* Hourly Activity Bar Chart */}
              <div className="panel chart-panel">
                <div className="panel-header">
                  <div>
                    <h3>Hourly Fleet Activity & Schedule Adherence</h3>
                    <p>On-time vs delayed departures throughout the operational day</p>
                  </div>
                </div>

                <div style={{ width: "100%", height: 300 }}>
                  <ResponsiveContainer>
                    <BarChart data={analytics?.hourlyActivity || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="time" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }} />
                      <Bar dataKey="onTime" fill="#10b981" name="On Time" />
                      <Bar dataKey="delayed" fill="#f59e0b" name="Delayed" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Status Distribution Pie Chart */}
              <div className="panel chart-panel">
                <div className="panel-header">
                  <div>
                    <h3>Fleet Operational Distribution</h3>
                    <p>Active vs Delayed vs Inactive vehicle breakdown</p>
                  </div>
                </div>

                <div style={{ width: "100%", height: 300 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={analytics?.statusDistribution || [
                          { name: "Active", value: 4, color: "#10b981" },
                          { name: "Delayed", value: 1, color: "#f59e0b" }
                        ]}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        label
                      >
                        {(analytics?.statusDistribution || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Add / Edit Bus Modal */}
      {showBusModal && (
        <div className="modal-backdrop" onClick={() => setShowBusModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingBusId ? "Edit Bus Information" : "Register New Fleet Bus"}</h3>
              <button className="close-btn" onClick={() => setShowBusModal(false)}>✕</button>
            </div>

            <form onSubmit={handleSaveBus}>
              <div className="form-group">
                <label>Bus Registration Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MH10AB1234"
                  value={busForm.busNumber}
                  onChange={(e) => setBusForm({ ...busForm, busNumber: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Bus Service Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sangli Express / Metro Shuttle"
                  value={busForm.busName}
                  onChange={(e) => setBusForm({ ...busForm, busName: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Origin (Source)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sangli CBS"
                  value={busForm.source}
                  onChange={(e) => setBusForm({ ...busForm, source: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Destination</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Swargate Station"
                  value={busForm.destination}
                  onChange={(e) => setBusForm({ ...busForm, destination: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Route Sequence (comma separated stops)</label>
                <input
                  type="text"
                  placeholder="e.g. Sangli CBS, Vishrambag Circle, Karad, Pune"
                  value={busForm.route}
                  onChange={(e) => setBusForm({ ...busForm, route: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Assign Driver</label>
                <select
                  value={busForm.driver}
                  onChange={(e) => setBusForm({ ...busForm, driver: e.target.value })}
                >
                  <option value="">No Driver Assigned</option>
                  {drivers.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Operational Status</label>
                <select
                  value={busForm.status}
                  onChange={(e) => setBusForm({ ...busForm, status: e.target.value })}
                >
                  <option value="active">Active</option>
                  <option value="delayed">Delayed</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <button className="btn btn-primary" type="submit" style={{ width: "100%", marginTop: "12px" }}>
                {editingBusId ? "Update Bus Record" : "Add to Fleet"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Stop Modal */}
      {showStopModal && (
        <div className="modal-backdrop" onClick={() => setShowStopModal(false)}>
          <div className="modal-content stop-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>{editingStopId ? "Edit Transit Stop" : "Define Transit Stop"}</h3>
                <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#94a3b8" }}>
                  {editingStopId
                    ? "Update geographic coordinates and details for this boarding stop"
                    : "Add a new municipal passenger boarding point to the transit network"}
                </p>
              </div>
              <button className="close-btn" onClick={() => setShowStopModal(false)}>✕</button>
            </div>

            {stopFormError && (
              <div className="modal-error-banner">
                <AlertTriangle size={16} />
                <span>{stopFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveStop}>
              <div className="form-group">
                <label>Stop Name <span style={{ color: "#ef4444" }}>*</span></label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Vishrambag Circle"
                  value={stopForm.name}
                  onChange={(e) => setStopForm({ ...stopForm, name: e.target.value })}
                />
                <small style={{ color: "#64748b", fontSize: "11px" }}>
                  Official display name of the bus terminal or roadside stop
                </small>
              </div>

              <div className="form-group">
                <label>City / Locality <span style={{ color: "#ef4444" }}>*</span></label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sangli, Miraj, Kolhapur, Pune"
                  value={stopForm.city}
                  onChange={(e) => setStopForm({ ...stopForm, city: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Latitude (-90° to +90°) <span style={{ color: "#ef4444" }}>*</span></label>
                <input
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  required
                  placeholder="e.g. 16.8455"
                  value={stopForm.latitude}
                  onChange={(e) => setStopForm({ ...stopForm, latitude: e.target.value })}
                />
                <small style={{ color: "#64748b", fontSize: "11px" }}>
                  Geographical north/south coordinate between -90.0000 and +90.0000
                </small>
              </div>

              <div className="form-group">
                <label>Longitude (-180° to +180°) <span style={{ color: "#ef4444" }}>*</span></label>
                <input
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  required
                  placeholder="e.g. 74.6015"
                  value={stopForm.longitude}
                  onChange={(e) => setStopForm({ ...stopForm, longitude: e.target.value })}
                />
                <small style={{ color: "#64748b", fontSize: "11px" }}>
                  Geographical east/west coordinate between -180.0000 and +180.0000
                </small>
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setShowStopModal(false)}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={stopSubmitting}
                  style={{ flex: 2 }}
                >
                  {stopSubmitting
                    ? "Saving..."
                    : editingStopId
                    ? "Save Changes"
                    : "Create Transit Stop"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Authorize & Register Driver Modal */}
      {showDriverModal && (
        <div className="modal-backdrop" onClick={() => setShowDriverModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>Authorize & Register Driver</h3>
                <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#94a3b8" }}>
                  Grant transport authority authentication and mobile login credentials to driver personnel
                </p>
              </div>
              <button className="close-btn" onClick={() => setShowDriverModal(false)}>✕</button>
            </div>

            {driverFormError && (
              <div className="modal-error-banner">
                <AlertTriangle size={16} />
                <span>{driverFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveDriver}>
              <div className="form-group">
                <label>Driver Full Name <span style={{ color: "#ef4444" }}>*</span></label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Patil"
                  value={driverForm.name}
                  onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Driver Email (Login ID) <span style={{ color: "#ef4444" }}>*</span></label>
                <input
                  type="email"
                  required
                  placeholder="e.g. driver.ramesh@transitiq.gov"
                  value={driverForm.email}
                  onChange={(e) => setDriverForm({ ...driverForm, email: e.target.value })}
                />
                <small style={{ color: "#64748b", fontSize: "11px" }}>
                  Used by the driver on mobile phone to log into the driver portal
                </small>
              </div>

              <div className="form-group">
                <label>Temporary Password (min 8 characters) <span style={{ color: "#ef4444" }}>*</span></label>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="••••••••"
                  value={driverForm.password}
                  onChange={(e) => setDriverForm({ ...driverForm, password: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Assign to Fleet Bus (Optional)</label>
                <select
                  value={driverForm.assignBusId}
                  onChange={(e) => setDriverForm({ ...driverForm, assignBusId: e.target.value })}
                >
                  <option value="">-- No Bus Assigned (Assign Later) --</option>
                  {buses.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.busNumber} — {b.busName} ({b.source} → {b.destination})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{
                background: "rgba(16, 185, 129, 0.1)",
                border: "1px solid rgba(16, 185, 129, 0.25)",
                borderRadius: "8px",
                padding: "10px 14px",
                margin: "14px 0",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontSize: "12px",
                color: "#34d399"
              }}>
                <CheckCircle2 size={16} />
                <span>Account will be pre-authorized with high-accuracy mobile telemetry permissions.</span>
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setShowDriverModal(false)}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={driverSubmitting}
                  style={{ flex: 2 }}
                >
                  {driverSubmitting ? "Authorizing..." : "Authorize & Create Driver"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
