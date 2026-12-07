import { useEffect, useState, useRef, useMemo } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

// Validate latitude and longitude strictly within geographic boundaries
const isValidCoordinate = (lat, lon) => {
  const nLat = Number(lat);
  const nLon = Number(lon);
  return (
    Number.isFinite(nLat) &&
    Number.isFinite(nLon) &&
    nLat >= -90 &&
    nLat <= 90 &&
    nLon >= -180 &&
    nLon <= 180 &&
    !(nLat === 0 && nLon === 0)
  );
};

// Format timestamp into human-readable relative time
const formatRelativeTime = (timestamp) => {
  if (!timestamp) return "Awaiting GPS sync";
  const date = new Date(timestamp);
  if (isNaN(date.getTime())) return "Awaiting GPS sync";
  const secondsAgo = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secondsAgo < 5) return "Just now";
  if (secondsAgo < 60) return `${secondsAgo}s ago`;
  const minutesAgo = Math.floor(secondsAgo / 60);
  if (minutesAgo < 60) return `${minutesAgo}m ago`;
  const hoursAgo = Math.floor(minutesAgo / 60);
  if (hoursAgo < 24) return `${hoursAgo}h ago`;
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

// Passenger location marker
const passengerIcon = L.divIcon({
  className: "custom-passenger-icon",
  html: `
    <div style="position: relative; width: 24px; height: 24px;">
      <div style="position: absolute; width: 24px; height: 24px; background: #38bdf8; border-radius: 50%; opacity: 0.5;"></div>
      <div style="position: absolute; top: 4px; left: 4px; width: 16px; height: 16px; background: #2563eb; border: 2.5px solid white; border-radius: 50%; box-shadow: 0 2px 6px rgba(0,0,0,0.5);"></div>
    </div>
  `,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

// Nearest transit stop marker
const nearestStopIcon = L.divIcon({
  className: "custom-nearest-stop-icon",
  html: `
    <div style="
      background: #10b981;
      color: white;
      border: 2px solid white;
      border-radius: 12px;
      padding: 3px 8px;
      font-size: 11px;
      font-weight: 700;
      box-shadow: 0 3px 8px rgba(0,0,0,0.5);
      display: inline-flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
    ">
      <span>⭐</span>
      <span>Nearest Stop</span>
    </div>
  `,
  iconSize: [95, 24],
  iconAnchor: [47, 24],
});

// Regular transit stop marker
const standardStopIcon = L.divIcon({
  className: "custom-stop-icon",
  html: '<div style="font-size:22px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));">🚏</div>',
  iconSize: [26, 26],
  iconAnchor: [13, 26],
});

// Bus marker generator with state styling
const createBusIcon = (busNumber, isSelected, status = "active", etaText) => {
  const isDelayed = status?.toLowerCase() === "delayed";
  const bg = isSelected ? "#0ea5e9" : isDelayed ? "#b45309" : "#0f172a";
  const border = isSelected ? "#38bdf8" : isDelayed ? "#f59e0b" : "#38bdf8";

  return L.divIcon({
    className: "custom-bus-icon",
    html: `
      <div style="
        background: ${bg};
        color: white;
        border: 2px solid ${border};
        border-radius: 8px;
        padding: 3px 7px;
        font-size: 11px;
        font-weight: 700;
        box-shadow: 0 3px 10px rgba(0,0,0,0.6);
        display: inline-flex;
        align-items: center;
        gap: 4px;
        white-space: nowrap;
        cursor: pointer;
        transition: transform 0.15s ease;
      ">
        <span>🚌</span>
        <span>${busNumber}</span>
        ${
          etaText
            ? `<span style="background: rgba(0,0,0,0.35); padding: 1px 4px; border-radius: 4px; font-size: 9px; color: #a5f3fc;">${etaText}</span>`
            : ""
        }
      </div>
    `,
    iconSize: [90, 24],
    iconAnchor: [45, 24],
  });
};

// Cluster & Spiderfy overlapping bus markers
const spiderfyOverlappingBuses = (busList) => {
  const clusters = [];
  const threshold = 0.00035; // ~38 meters grouping threshold

  busList.forEach((bus) => {
    const lat = Number(bus.location.latitude);
    const lon = Number(bus.location.longitude);

    let foundCluster = clusters.find((cluster) => {
      const dLat = Math.abs(cluster.centerLat - lat);
      const dLon = Math.abs(cluster.centerLon - lon);
      return dLat < threshold && dLon < threshold;
    });

    if (foundCluster) {
      foundCluster.buses.push(bus);
    } else {
      clusters.push({
        centerLat: lat,
        centerLon: lon,
        buses: [bus],
      });
    }
  });

  const spiderfiedItems = [];

  clusters.forEach((cluster) => {
    const count = cluster.buses.length;
    if (count === 1) {
      const bus = cluster.buses[0];
      spiderfiedItems.push({
        bus,
        displayLat: cluster.centerLat,
        displayLon: cluster.centerLon,
        isSpiderfied: false,
        centerLat: cluster.centerLat,
        centerLon: cluster.centerLon,
      });
    } else {
      const radiusDeg = 0.00038; // ~42 meters radial offset
      cluster.buses.forEach((bus, index) => {
        const angle = (2 * Math.PI * index) / count - Math.PI / 2;
        const displayLat = cluster.centerLat + radiusDeg * Math.cos(angle);
        const displayLon =
          cluster.centerLon +
          (radiusDeg / Math.cos((cluster.centerLat * Math.PI) / 180)) *
            Math.sin(angle);

        spiderfiedItems.push({
          bus,
          displayLat,
          displayLon,
          isSpiderfied: true,
          centerLat: cluster.centerLat,
          centerLon: cluster.centerLon,
        });
      });
    }
  });

  return spiderfiedItems;
};

// Helper: Fits map bounds to valid bus coordinates & passenger location on data load
function FitBoundsController({ validBuses, centerLat, centerLng, defaultZoom, passengerLocation }) {
  const map = useMap();
  const hasFittedRef = useRef(false);

  useEffect(() => {
    const coords = [];

    if (
      passengerLocation &&
      isValidCoordinate(passengerLocation.latitude, passengerLocation.longitude)
    ) {
      coords.push([
        Number(passengerLocation.latitude),
        Number(passengerLocation.longitude),
      ]);
    }

    validBuses.forEach((b) => {
      if (isValidCoordinate(b.location?.latitude, b.location?.longitude)) {
        coords.push([
          Number(b.location.latitude),
          Number(b.location.longitude),
        ]);
      }
    });

    if (coords.length > 0) {
      if (coords.length === 1) {
        map.setView(coords[0], 14, { animate: true });
      } else {
        const bounds = L.latLngBounds(coords);
        if (bounds.isValid()) {
          map.fitBounds(bounds.pad(0.14), { maxZoom: 15, animate: true });
        }
      }
      hasFittedRef.current = true;
    } else if (!hasFittedRef.current) {
      map.setView([centerLat, centerLng], defaultZoom);
    }
  }, [validBuses, passengerLocation, centerLat, centerLng, defaultZoom, map]);

  return null;
}

// Helper: Pans to selected bus smoothly when selection changes
function MapUpdater({ latitude, longitude, zoom }) {
  const map = useMap();

  useEffect(() => {
    const lat = Number(latitude);
    const lon = Number(longitude);

    if (isValidCoordinate(lat, lon)) {
      map.setView([lat, lon], zoom || map.getZoom(), { animate: true });
    }
  }, [latitude, longitude, zoom, map]);

  return null;
}

export default function BusMap({
  latitude = 16.8524,
  longitude = 74.5815,
  passengerLocation = null,
  nearestStop = null,
  stops = [],
  buses = [],
  selectedBusId = "",
  onSelectBus = () => {},
}) {
  const [internalBuses, setInternalBuses] = useState([]);

  // Auto-fetch from backend API if no buses were passed as props
  useEffect(() => {
    if (buses && buses.length > 0) {
      setInternalBuses(buses);
      return;
    }

    let isMounted = true;
    const fetchLiveFleet = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API_URL}/api/location/live/all`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.buses) {
            setInternalBuses(data.buses);
          }
        }
      } catch (e) {
        console.error("BusMap auto-fetch error:", e);
      }
    };

    fetchLiveFleet();
    const interval = setInterval(fetchLiveFleet, 12000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [buses]);

  const rawBuses = buses && buses.length > 0 ? buses : internalBuses;

  // 1. Deduplicate by unique bus._id to guarantee no duplicate markers
  const dedupedBuses = useMemo(() => {
    const map = new Map();
    rawBuses.forEach((b) => {
      if (!b) return;
      const id = String(b._id || b.id || "");
      if (!id) return;
      if (!map.has(id)) {
        map.set(id, b);
      } else {
        const existing = map.get(id);
        const existingTime = new Date(
          existing.location?.recordedAt ||
            existing.location?.lastUpdated ||
            existing.updatedAt ||
            0
        ).getTime();
        const newTime = new Date(
          b.location?.recordedAt ||
            b.location?.lastUpdated ||
            b.updatedAt ||
            0
        ).getTime();
        if (newTime >= existingTime) {
          map.set(id, b);
        }
      }
    });
    return Array.from(map.values());
  }, [rawBuses]);

  // 2. Strict filtering: only buses with valid numeric GPS coordinates are rendered as markers
  const validBuses = useMemo(() => {
    return dedupedBuses.filter((bus) => {
      const loc = bus.location;
      return loc && isValidCoordinate(loc.latitude, loc.longitude);
    });
  }, [dedupedBuses]);

  // 3. Spiderfy overlapping buses within ~38m of each other
  const spiderfiedBuses = useMemo(() => {
    return spiderfyOverlappingBuses(validBuses);
  }, [validBuses]);

  const centerLat = Number(passengerLocation?.latitude ?? latitude);
  const centerLng = Number(passengerLocation?.longitude ?? longitude);

  const selectedBus = dedupedBuses.find((b) => b._id === selectedBusId);

  // Line from Passenger to Nearest Stop (walking path)
  const walkingPolyline =
    passengerLocation &&
    nearestStop &&
    isValidCoordinate(passengerLocation.latitude, passengerLocation.longitude) &&
    isValidCoordinate(nearestStop.latitude, nearestStop.longitude)
      ? [
          [
            Number(passengerLocation.latitude),
            Number(passengerLocation.longitude),
          ],
          [Number(nearestStop.latitude), Number(nearestStop.longitude)],
        ]
      : null;

  // Line from Nearest Stop to Selected Bus (transit path)
  const transitPolyline =
    nearestStop &&
    selectedBus?.location &&
    isValidCoordinate(nearestStop.latitude, nearestStop.longitude) &&
    isValidCoordinate(
      selectedBus.location.latitude,
      selectedBus.location.longitude
    )
      ? [
          [Number(nearestStop.latitude), Number(nearestStop.longitude)],
          [
            Number(selectedBus.location.latitude),
            Number(selectedBus.location.longitude),
          ],
        ]
      : null;

  return (
    <div className="bus-map-container" style={{ position: "relative" }}>
      {/* Empty State Banner when no buses have valid live GPS coordinates */}
      {validBuses.length === 0 && (
        <div className="bus-map-no-telemetry-banner">
          <div className="telemetry-banner-icon">🛰️</div>
          <div className="telemetry-banner-content">
            <strong>No Live Fleet GPS Telemetry</strong>
            <span>
              No active buses are currently transmitting valid GPS coordinates.
              Showing transit network & stations.
            </span>
          </div>
        </div>
      )}

      <MapContainer
        center={[centerLat, centerLng]}
        zoom={13}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Fit Bounds Controller to accommodate valid buses & passenger */}
        <FitBoundsController
          validBuses={validBuses}
          centerLat={centerLat}
          centerLng={centerLng}
          defaultZoom={13}
          passengerLocation={passengerLocation}
        />

        {/* Walking line to nearest stop */}
        {walkingPolyline && (
          <Polyline
            positions={walkingPolyline}
            pathOptions={{
              color: "#38bdf8",
              dashArray: "6, 8",
              weight: 3,
              opacity: 0.85,
            }}
          />
        )}

        {/* Transit connection line to selected bus */}
        {transitPolyline && (
          <Polyline
            positions={transitPolyline}
            pathOptions={{
              color: "#10b981",
              dashArray: "4, 6",
              weight: 3,
              opacity: 0.75,
            }}
          />
        )}

        {/* Passenger's current live location */}
        {passengerLocation &&
          isValidCoordinate(
            passengerLocation.latitude,
            passengerLocation.longitude
          ) && (
            <>
              <Marker
                position={[
                  Number(passengerLocation.latitude),
                  Number(passengerLocation.longitude),
                ]}
                icon={passengerIcon}
              >
                <Popup>
                  <div style={{ padding: "4px", minWidth: "160px" }}>
                    <strong style={{ color: "#0284c7" }}>
                      📍 Your Current Location
                    </strong>
                    <br />
                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                      Lat: {Number(passengerLocation.latitude).toFixed(5)}, Lng:{" "}
                      {Number(passengerLocation.longitude).toFixed(5)}
                    </span>
                    {nearestStop && (
                      <div
                        style={{
                          marginTop: "6px",
                          fontSize: "12px",
                          borderTop: "1px solid #e2e8f0",
                          paddingTop: "4px",
                        }}
                      >
                        Nearest Stop: <strong>{nearestStop.name}</strong>
                        <br />
                        Distance: <strong>{nearestStop.distanceKm} km</strong> (~
                        {nearestStop.walkMinutes ||
                          Math.round(nearestStop.distanceKm * 13)}{" "}
                        min walk)
                      </div>
                    )}
                  </div>
                </Popup>
              </Marker>

              {/* Radar coverage circle */}
              <Circle
                center={[
                  Number(passengerLocation.latitude),
                  Number(passengerLocation.longitude),
                ]}
                radius={3000}
                pathOptions={{
                  color: "#38bdf8",
                  fillColor: "#38bdf8",
                  fillOpacity: 0.05,
                  weight: 1.5,
                }}
              />
            </>
          )}

        {/* Bus Stops */}
        {stops.map((stop) => {
          if (!isValidCoordinate(stop.latitude, stop.longitude)) return null;
          const isNearest = nearestStop && stop._id === nearestStop._id;

          return (
            <Marker
              key={`stop-${stop._id}`}
              position={[Number(stop.latitude), Number(stop.longitude)]}
              icon={isNearest ? nearestStopIcon : standardStopIcon}
            >
              <Popup>
                <div style={{ padding: "4px", minWidth: "160px" }}>
                  <strong>🚏 {stop.name || stop.stopName}</strong>
                  <div style={{ fontSize: "12px", color: "#475569" }}>
                    City: {stop.city || "Transit Corridor"}
                  </div>
                  {stop.distanceKm != null && (
                    <div style={{ marginTop: "4px", fontSize: "12px" }}>
                      <div>
                        Distance: <strong>{stop.distanceKm} km</strong>
                      </div>
                      <div>
                        Walk Time: ~
                        <strong>
                          {stop.walkMinutes ||
                            Math.round(stop.distanceKm * 13)}{" "}
                          mins
                        </strong>
                      </div>
                    </div>
                  )}
                  {isNearest && (
                    <div
                      style={{
                        marginTop: "6px",
                        color: "#10b981",
                        fontWeight: "bold",
                        fontSize: "11px",
                      }}
                    >
                      ⭐ Nearest Transit Station
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Live buses (spiderfied, deduplicated, verified coordinates) */}
        {spiderfiedBuses.map((item) => {
          const { bus, displayLat, displayLon, isSpiderfied, centerLat, centerLon } =
            item;
          const loc = bus.location;
          const isSelected = bus._id === selectedBusId;
          const busIcon = createBusIcon(
            bus.busNumber,
            isSelected,
            bus.status,
            bus.etaFormatted
          );

          const lastUpdatedStr = formatRelativeTime(
            loc.recordedAt || loc.lastUpdated || bus.updatedAt
          );

          return (
            <div key={`bus-group-${bus._id}`}>
              {/* Spiderfy line from hub center to separated bus marker */}
              {isSpiderfied && (
                <Polyline
                  positions={[
                    [centerLat, centerLon],
                    [displayLat, displayLon],
                  ]}
                  pathOptions={{
                    color: "#38bdf8",
                    dashArray: "3, 4",
                    weight: 1.5,
                    opacity: 0.7,
                  }}
                />
              )}

              <Marker
                key={bus._id}
                position={[displayLat, displayLon]}
                icon={busIcon}
                eventHandlers={{
                  click: () => onSelectBus(bus._id),
                }}
              >
                <Popup>
                  <div style={{ minWidth: "210px", padding: "4px" }}>
                    {/* Header */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <strong style={{ fontSize: "14px", color: "#0ea5e9" }}>
                        🚌 {bus.busNumber}
                      </strong>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          textTransform: "uppercase",
                          background:
                            bus.status === "active"
                              ? "#dcfce7"
                              : bus.status === "delayed"
                              ? "#fef3c7"
                              : "#f1f5f9",
                          color:
                            bus.status === "active"
                              ? "#15803d"
                              : bus.status === "delayed"
                              ? "#b45309"
                              : "#475569",
                        }}
                      >
                        {bus.status || "Active"}
                      </span>
                    </div>

                    {/* Bus Name */}
                    <div
                      style={{
                        margin: "4px 0 2px",
                        fontWeight: 600,
                        fontSize: "12px",
                      }}
                    >
                      {bus.busName}
                    </div>

                    {/* Route Corridor */}
                    <div
                      style={{
                        fontSize: "11px",
                        color: "#475569",
                        marginBottom: "4px",
                      }}
                    >
                      <strong>Route:</strong> {bus.source} → {bus.destination}
                    </div>

                    {bus.route && bus.route.length > 0 && (
                      <div
                        style={{
                          fontSize: "10px",
                          color: "#64748b",
                          marginBottom: "6px",
                        }}
                      >
                        via {bus.route.join(" • ")}
                      </div>
                    )}

                    {/* Telemetry Details */}
                    <div
                      style={{
                        borderTop: "1px solid #e2e8f0",
                        paddingTop: "6px",
                        marginTop: "4px",
                        fontSize: "11px",
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: "4px",
                      }}
                    >
                      <div>
                        Speed: <strong>{loc.speed || 0} km/h</strong>
                      </div>
                      <div>
                        Heading: <strong>{loc.heading || 0}°</strong>
                      </div>
                      <div style={{ gridColumn: "span 2" }}>
                        🕒 GPS Update: <strong>{lastUpdatedStr}</strong>
                      </div>
                      {bus.driver && (
                        <div
                          style={{
                            gridColumn: "span 2",
                            color: "#334155",
                            fontSize: "11px",
                          }}
                        >
                          Driver: <strong>{bus.driver.name || "Assigned"}</strong>
                        </div>
                      )}
                    </div>

                    {bus.distanceToStopKm != null && (
                      <div
                        style={{
                          marginTop: "6px",
                          paddingTop: "4px",
                          borderTop: "1px dashed #cbd5e1",
                          fontSize: "11px",
                        }}
                      >
                        <div>
                          Distance to Stop:{" "}
                          <strong>{bus.distanceToStopKm} km</strong>
                        </div>
                        <div>
                          ETA:{" "}
                          <strong style={{ color: "#16a34a" }}>
                            {bus.etaFormatted || "Calculating..."}
                          </strong>
                        </div>
                      </div>
                    )}

                    {/* Track Bus Action */}
                    <button
                      style={{
                        marginTop: "8px",
                        width: "100%",
                        padding: "6px 10px",
                        background: isSelected ? "#0284c7" : "#0f172a",
                        color: "white",
                        border: "none",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "11px",
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "4px",
                      }}
                      onClick={() => onSelectBus(bus._id)}
                    >
                      {isSelected ? "✓ Currently Tracking" : "Track This Bus"}
                    </button>
                  </div>
                </Popup>
              </Marker>
            </div>
          );
        })}

        {/* Selected Bus Pan Updater */}
        {selectedBus?.location &&
          isValidCoordinate(
            selectedBus.location.latitude,
            selectedBus.location.longitude
          ) && (
            <MapUpdater
              latitude={selectedBus.location.latitude}
              longitude={selectedBus.location.longitude}
            />
          )}
      </MapContainer>
    </div>
  );
}