import { Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import PassengerDashboard from "./pages/PassengerDashboard";
import AuthorityDashboard from "./pages/AuthorityDashboard";
import DriverDashboard from "./pages/DriverDashboard";
import "./App.css";

function ProtectedDashboard({ children }) {
  const token = localStorage.getItem("token");
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      {/* Landing & Welcome Page */}
      <Route path="/" element={<Landing />} />

      {/* Authentication */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Passenger Dashboard */}
      <Route
        path="/dashboard"
        element={
          <ProtectedDashboard>
            <PassengerDashboard />
          </ProtectedDashboard>
        }
      />

      {/* Transport Authority Control Center */}
      <Route
        path="/authority"
        element={
          <ProtectedDashboard>
            <AuthorityDashboard />
          </ProtectedDashboard>
        }
      />
      <Route path="/admin" element={<Navigate to="/authority" replace />} />

      {/* Driver GPS Broadcaster */}
      <Route
        path="/driver"
        element={
          <ProtectedDashboard>
            <DriverDashboard />
          </ProtectedDashboard>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}