import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Bus, Navigation, Activity, Compass, LogOut, CheckCircle, AlertTriangle, Clock, Edit3, Plus, X } from "lucide-react";
import { API_URL } from "../config";

export default function DriverDashboard() {
  const navigate = useNavigate();
  const [sharing, setSharing] = useState(false);
  const [statusText, setStatusText] = useState("Location sharing is paused.");
  const [coords, setCoords] = useState(null);
  const [speed, setSpeed] = useState(0);
  const [heading, setHeading] = useState(0);
  const [lastUpdateTime, setLastUpdateTime] = useState(null);
  const [assignedBus, setAssignedBus] = useState(null);
  const [allBuses, setAllBuses] = useState([]);
  const [showBusModal, setShowBusModal] = useState(false);
  const [modalMode, setModalMode] = useState("create"); // "create" or "select"
  const [busForm, setBusForm] = useState({
    busNumber: "",
    busName: "",
    source: "",
    destination: "",
    route: ""
  });
  const [selectedExistingBusId, setSelectedExistingBusId] = useState("");
  const watchIdRef = useRef(null);

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const fetchAssignedBus = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/buses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const list = data.buses || [];
        setAllBuses(list);
        const found = list.find((b) => b.driver?._id === user.id || b.driver === user.id);
        if (found) setAssignedBus(found);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRegisterBus = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      if (modalMode === "select") {
        if (!selectedExistingBusId) {
          alert("Please select a bus from the fleet.");
          return;
        }
        const res = await fetch(`${API_URL}/api/buses/${selectedExistingBusId}/assign-driver`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ driverId: user.id })
        });
        if (res.ok) {
          const d = await res.json();
          setAssignedBus(d.bus);
          setShowBusModal(false);
          await fetchAssignedBus();
        } else {
          const d = await res.json();
          alert(d.message || "Failed to assign bus");
        }
        return;
      }

      // Create new bus
      const res = await fetch(`${API_URL}/api/buses/driver-register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(busForm)
      });
      if (res.ok) {
        const data = await res.json();
        setAssignedBus(data.bus);
        setShowBusModal(false);
        setBusForm({ busNumber: "", busName: "", source: "", destination: "", route: "" });
        await fetchAssignedBus();
      } else {
        const data = await res.json();
        alert(data.message || "Failed to register bus");
      }
    } catch (err) {
      console.error("Bus registration failed:", err);
      alert("Error registering bus route.");
    }
  };

  useEffect(() => {
    fetchAssignedBus();
    return () => {
      if (watchIdRef.current) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, []);

  // Lock body scroll when modal is active
  useEffect(() => {
    if (showBusModal) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [showBusModal]);

  const startSharing = () => {
    if (!navigator.geolocation) {
      setStatusText("Geolocation is not supported by your mobile browser.");
      return;
    }

    const token = localStorage.getItem("token");
    setSharing(true);
    setStatusText("Acquiring high-accuracy mobile GPS...");

    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const spd = pos.coords.speed != null ? Math.round(pos.coords.speed * 3.6) : 32;
        const hdg = pos.coords.heading || 0;

        setCoords({ lat, lng });
        setSpeed(spd);
        setHeading(hdg);

        try {
          const res = await fetch(`${API_URL}/api/location/update`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              latitude: lat,
              longitude: lng,
              speed: spd,
              heading: hdg
            })
          });

          if (res.ok) {
            const timeStr = new Date().toLocaleTimeString();
            setLastUpdateTime(timeStr);
            setStatusText(`● Live GPS streaming actively to passenger radar (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
          } else {
            const d = await res.json();
            setStatusText(`Telemetry notice: ${d.message || "Failed to update bus location"}`);
          }
        } catch (err) {
          setStatusText("Network error sending coordinates. Check your mobile internet connection.");
        }
      },
      (err) => {
        let errDesc = err.message;
        if (err.code === 1) {
          errDesc = "GPS permission denied. Please allow location access in your mobile browser address bar or phone settings.";
        } else if (err.code === 2) {
          errDesc = "GPS position unavailable. Please ensure Location/GPS is turned ON on your phone.";
        } else if (err.code === 3) {
          errDesc = "GPS signal request timed out. Retrying in background...";
        }
        setStatusText(`GPS Error: ${errDesc}`);
        setSharing(false);
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 12000 }
    );
  };

  const stopSharing = () => {
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setSharing(false);
    setStatusText("Location sharing stopped.");
  };

  const handleLogout = () => {
    stopSharing();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="driver-dashboard-page">
      <header className="driver-header">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div className="brand-icon">
            <Bus size={22} color="#ffffff" />
          </div>
          <div>
            <h2>TransitIQ Driver Console</h2>
            <small>LIVE VEHICLE TELEMETRY</small>
          </div>
        </div>
        <button className="btn btn-secondary btn-sm btn-touch" onClick={handleLogout}>
          <LogOut size={16} /> Logout
        </button>
      </header>

      <main className="driver-main-container">
        <div className="driver-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <div>
              <h3>Driver: {user.name || "Assigned Driver"}</h3>
              <p style={{ color: "#94a3b8", margin: "2px 0 0" }}>{user.email}</p>
            </div>
            <span className={`live-status-pill ${sharing ? "active" : ""}`}>
              {sharing ? "● BROADCASTING LIVE" : "○ DRIVER STANDBY"}
            </span>
          </div>

          {assignedBus ? (
            <div className="assigned-bus-box">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <span className="bus-number-badge">{assignedBus.busNumber}</span>
                  <h4>{assignedBus.busName}</h4>
                  <p>Route: {assignedBus.source} → {assignedBus.destination}</p>
                  <small style={{ color: "#38bdf8" }}>Stops: {(assignedBus.route || []).join(" • ")}</small>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setBusForm({
                      busNumber: assignedBus.busNumber,
                      busName: assignedBus.busName,
                      source: assignedBus.source,
                      destination: assignedBus.destination,
                      route: (assignedBus.route || []).join(", ")
                    });
                    setModalMode("create");
                    setShowBusModal(true);
                  }}
                  title="Configure Route"
                >
                  <Edit3 size={14} /> Edit Route
                </button>
              </div>
            </div>
          ) : (
            <div className="assigned-bus-box">
              <span className="bus-number-badge">UNASSIGNED</span>
              <h4>No Bus Assigned Yet</h4>
              <p>You can register your own bus and route or claim an existing fleet bus.</p>
              <button
                className="btn btn-primary btn-sm"
                style={{ marginTop: "10px" }}
                onClick={() => {
                  setModalMode("create");
                  setShowBusModal(true);
                }}
              >
                <Plus size={14} /> Register / Select My Bus & Route
              </button>
            </div>
          )}

          {/* Bus Setup Modal for Driver */}
          {showBusModal && (
            <div className="modal-backdrop">
              <div className="modal-content">
                <div className="modal-header">
                  <h3>Driver Bus & Route Setup</h3>
                  <button className="close-btn" onClick={() => setShowBusModal(false)}>
                    <X size={18} />
                  </button>
                </div>

                <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${modalMode === "create" ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => setModalMode("create")}
                  >
                    + Register New Bus & Route
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${modalMode === "select" ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => setModalMode("select")}
                  >
                    Select Fleet Bus
                  </button>
                </div>

                <form onSubmit={handleRegisterBus}>
                  {modalMode === "select" ? (
                    <div>
                      <label style={{ display: "block", marginBottom: "6px", fontSize: "13px" }}>
                        Choose Bus from Fleet:
                      </label>
                      <select
                        className="modal-select"
                        value={selectedExistingBusId}
                        onChange={(e) => setSelectedExistingBusId(e.target.value)}
                        required
                      >
                        <option value="">-- Choose Bus --</option>
                        {allBuses.map((b) => (
                          <option key={b._id} value={b._id}>
                            {b.busNumber} - {b.busName} ({b.source} → {b.destination})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <>
                      <div style={{ marginBottom: "12px" }}>
                        <label style={{ display: "block", marginBottom: "4px", fontSize: "12px" }}>Bus Number (e.g. MH10AZ5555)</label>
                        <input
                          type="text"
                          className="modal-select"
                          placeholder="MH10AZ5555"
                          value={busForm.busNumber}
                          onChange={(e) => setBusForm({ ...busForm, busNumber: e.target.value })}
                          required
                        />
                      </div>

                      <div style={{ marginBottom: "12px" }}>
                        <label style={{ display: "block", marginBottom: "4px", fontSize: "12px" }}>Bus Line / Name</label>
                        <input
                          type="text"
                          className="modal-select"
                          placeholder="Sangli - Miraj Express"
                          value={busForm.busName}
                          onChange={(e) => setBusForm({ ...busForm, busName: e.target.value })}
                          required
                        />
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
                        <div>
                          <label style={{ display: "block", marginBottom: "4px", fontSize: "12px" }}>Origin / Starting Stop</label>
                          <input
                            type="text"
                            className="modal-select"
                            placeholder="Sangli CBS"
                            value={busForm.source}
                            onChange={(e) => setBusForm({ ...busForm, source: e.target.value })}
                            required
                          />
                        </div>
                        <div>
                          <label style={{ display: "block", marginBottom: "4px", fontSize: "12px" }}>Final Destination Stop</label>
                          <input
                            type="text"
                            className="modal-select"
                            placeholder="Swargate Station"
                            value={busForm.destination}
                            onChange={(e) => setBusForm({ ...busForm, destination: e.target.value })}
                            required
                          />
                        </div>
                      </div>

                      <div style={{ marginBottom: "16px" }}>
                        <label style={{ display: "block", marginBottom: "4px", fontSize: "12px" }}>Intermediate Stops (comma separated)</label>
                        <input
                          type="text"
                          className="modal-select"
                          placeholder="Vishrambag Circle, Miraj Junction, Karad"
                          value={busForm.route}
                          onChange={(e) => setBusForm({ ...busForm, route: e.target.value })}
                        />
                        <small style={{ color: "#94a3b8" }}>Stops will be shown on the live passenger route tracker</small>
                      </div>
                    </>
                  )}

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "16px" }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setShowBusModal(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary">
                      Save & Assign Bus
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="telemetry-box">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <div className="status-label">BROADCAST STATUS</div>
              {lastUpdateTime && (
                <div style={{ fontSize: "11px", color: "#38bdf8", display: "flex", alignItems: "center", gap: "4px" }}>
                  <Clock size={12} /> Last Sync: <strong>{lastUpdateTime}</strong>
                </div>
              )}
            </div>
            <div className={`status-display ${sharing ? "active" : ""}`}>
              {statusText}
            </div>

            {coords && (
              <div className="coords-grid">
                <div>Latitude: <strong>{coords.lat.toFixed(5)}</strong></div>
                <div>Longitude: <strong>{coords.lng.toFixed(5)}</strong></div>
                <div>Speed: <strong>{speed} km/h</strong></div>
                <div>Direction: <strong>{heading}°</strong></div>
              </div>
            )}
          </div>

          <div style={{ marginTop: "20px" }}>
            {!sharing ? (
              <button className="btn btn-primary btn-block btn-lg btn-touch" onClick={startSharing}>
                <Navigation size={18} /> Start Sharing Bus Location
              </button>
            ) : (
              <button className="btn btn-secondary btn-block btn-lg btn-touch" onClick={stopSharing}>
                ⏹ Stop Sharing Bus Location
              </button>
            )}
          </div>

          {/* Android / Mobile Browser Background Limitations Notice */}
          <div className="driver-background-notice">
            <div className="notice-header">
              <AlertTriangle size={16} color="#fbbf24" />
              <strong>Mobile Browser Background Notice</strong>
            </div>
            <p>
              Mobile operating systems (Android & iOS) pause or throttle web browser GPS watchers when the screen turns off, locks, or when switching to another app.
            </p>
            <ul>
              <li>Keep this browser tab open and on-screen while driving.</li>
              <li>Keep the phone mounted on your dashboard with a vehicle charger.</li>
              <li>If streaming pauses, tap <strong>"Start Sharing Bus Location"</strong> to resume live radar updates.</li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
