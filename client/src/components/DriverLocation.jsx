
import { useRef, useState } from "react";
import { API_URL } from "../config";

export default function DriverLocation() {
  const [status, setStatus] = useState("Location sharing is stopped.");
  const [sharing, setSharing] = useState(false);
  const watchId = useRef(null);

  const startSharing = () => {
    if (watchId.current !== null) return;

    const token = localStorage.getItem("token");

    if (!token) {
      setStatus("Driver token missing. Please log in first.");
      return;
    }

    if (!navigator.geolocation) {
      setStatus("Geolocation is not supported by this browser.");
      return;
    }

    setSharing(true);
    setStatus("Getting your mobile location...");

    watchId.current = navigator.geolocation.watchPosition(
      async (position) => {
        try {
          const response = await fetch(
            `${API_URL}/api/location/update`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                speed: position.coords.speed == null
                  ? 0
                  : position.coords.speed * 3.6,
                heading: position.coords.heading || 0,
              }),
            }
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Location update failed");
          }

          setStatus("Your mobile location is being shared.");
        } catch (error) {
          setStatus(error.message);
        }
      },
      (error) => {
        if (watchId.current !== null) {
          navigator.geolocation.clearWatch(watchId.current);
          watchId.current = null;
        }
        setSharing(false);
        setStatus(`Location error: ${error.message}`);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 15000,
      }
    );
  };

  const stopSharing = () => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }

    setSharing(false);
    setStatus("Location sharing stopped.");
  };

  return (
    <div style={{ margin: "20px 0" }}>
      <h2>Driver Location Sharing</h2>
      <p>{status}</p>

      {!sharing ? (
        <button onClick={startSharing}>
          Start Sharing Location
        </button>
      ) : (
        <button onClick={stopSharing}>
          Stop Sharing Location
        </button>
      )}
    </div>
  );
}
