
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { API_URL } from "../config";
import "./Auth.css";

export default function Login() {
    const navigate = useNavigate();
    const location = useLocation();

    const [form, setForm] = useState({
        email: "",
        password: ""
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/api/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: form.email.trim().toLowerCase(),
                    password: form.password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Login failed");
            }

            const user = data.user;
            const role = user?.role?.toLowerCase();

            if (!data.token || !["passenger", "driver", "admin"].includes(role)) {
                throw new Error(
                    "Login response is missing a valid token or user role."
                );
            }

            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(user));

            const roleName =
                role.charAt(0).toUpperCase() + role.slice(1);

            alert(`${roleName} login successful! Welcome to TransitIQ.`);

            if (role === "admin") {
                navigate("/authority", { replace: true });
            } else if (role === "driver") {
                navigate("/driver", { replace: true });
            } else {
                navigate("/dashboard", { replace: true });
            }
        } catch (err) {
            setError(err.message || "Unable to connect to the server");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <Link to="/login" className="auth-brand">
                    <span className="auth-brand-icon">T</span>
                    <span>TransitIQ</span>
                </Link>

                <div className="auth-heading">
                    <p className="auth-eyebrow">WELCOME BACK</p>
                    <h1>Sign in to TransitIQ</h1>
                    <p>Access your transport dashboard.</p>
                </div>

                {location.state?.message && (
                    <div className="auth-info" role="status">
                        {location.state.message}
                    </div>
                )}

                {error && (
                    <div className="auth-error" role="alert">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <label htmlFor="login-email">Email address</label>
                    <input
                        id="login-email"
                        type="email"
                        name="email"
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={handleChange}
                        autoComplete="email"
                        required
                    />

                    <label htmlFor="login-password">Password</label>
                    <input
                        id="login-password"
                        type="password"
                        name="password"
                        placeholder="Enter your password"
                        value={form.password}
                        onChange={handleChange}
                        autoComplete="current-password"
                        required
                    />

                    <button
                        className="auth-submit"
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? "Signing in..." : "Sign In"}
                    </button>
                </form>

                <p className="auth-footer">
                    New to TransitIQ?{" "}
                    <Link to="/register">Create an account</Link>
                </p>
            </div>
        </div>
    );
}
