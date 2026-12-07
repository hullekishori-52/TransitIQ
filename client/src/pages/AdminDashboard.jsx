
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_URL } from "../config";

export default function AdminDashboard() {
    const navigate = useNavigate();
    const [drivers, setDrivers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loadDrivers = async () => {
        setLoading(true);
        setError("");

        try {
            const token = localStorage.getItem("token");

            if (!token) {
                navigate("/login");
                return;
            }

            const response = await fetch(
                `${API_URL}/api/admin/pending-drivers`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load drivers.");
            }

            setDrivers(data.drivers || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDrivers();
    }, []);

    const updateApproval = async (driverId, status) => {
        setError("");
        setMessage("");

        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                `${API_URL}/api/admin/drivers/${driverId}/approval`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ status })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Approval update failed.");
            }

            setMessage(data.message);
            await loadDrivers();
        } catch (err) {
            setError(err.message);
        }
    };

    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    return (
        <main style={{ maxWidth: 1000, margin: "40px auto", padding: 20 }}>
            <header style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap"
            }}>
                <div>
                    <h1>TransitIQ Admin</h1>
                    <p>Review pending driver registration requests.</p>
                </div>

                <button onClick={logout}>Logout</button>
            </header>

            {error && <p role="alert" style={{ color: "crimson" }}>{error}</p>}
            {message && <p role="status" style={{ color: "green" }}>{message}</p>}

            <h2>Pending Drivers ({drivers.length})</h2>

            {loading ? (
                <p>Loading driver requests...</p>
            ) : drivers.length === 0 ? (
                <p>No pending driver requests.</p>
            ) : (
                <div style={{ overflowX: "auto" }}>
                    <table style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        textAlign: "left"
                    }}>
                        <thead>
                            <tr>
                                <th style={{ padding: 12 }}>Name</th>
                                <th style={{ padding: 12 }}>Email</th>
                                <th style={{ padding: 12 }}>Status</th>
                                <th style={{ padding: 12 }}>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {drivers.map((driver) => (
                                <tr key={driver._id}>
                                    <td style={{ padding: 12 }}>{driver.name}</td>
                                    <td style={{ padding: 12 }}>{driver.email}</td>
                                    <td style={{ padding: 12 }}>
                                        {driver.approvalStatus}
                                    </td>
                                    <td style={{ padding: 12 }}>
                                        <button
                                            onClick={() =>
                                                updateApproval(driver._id, "approved")
                                            }
                                        >
                                            Approve
                                        </button>{" "}
                                        <button
                                            onClick={() =>
                                                updateApproval(driver._id, "rejected")
                                            }
                                        >
                                            Reject
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </main>
    );
}
