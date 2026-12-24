
import { useState } from "react";
import "./AdminLogin.css";
import BASE_URL from "../../../config/api";

function AdminLogin({ onLogin }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            const response = await fetch(
        `${BASE_URL}/api/admin/auth/login`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email,
                        password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Admin login failed"
                );
            }

            // Send successful login details to App.jsx
            onLogin(data);

        } catch (error) {
            setError(error.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="admin-login-container">

            <div className="admin-login-card">

                <div className="admin-login-logo">
                    🥕
                </div>

                <h1>FreshVeg Admin</h1>

                <p className="admin-login-subtitle">
                    Sign in to manage your vegetable store
                </p>

                <form onSubmit={handleLogin}>

                    <div className="login-input-group">
                        <label>Email Address</label>

                        <input
                            type="email"
                            placeholder="Enter admin email"
                            value={email}
                            onChange={(e) =>
                                setEmail(e.target.value)
                            }
                            required
                        />
                    </div>

                    <div className="login-input-group">
                        <label>Password</label>

                        <input
                            type="password"
                            placeholder="Enter password"
                            value={password}
                            onChange={(e) =>
                                setPassword(e.target.value)
                            }
                            required
                        />
                    </div>

                    {error && (
                        <p className="admin-login-error">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="admin-login-button"
                    >
                        {loading ? "Signing in..." : "Login"}
                    </button>

                </form>

                <p className="admin-login-footer">
                    FreshVeg Admin Panel
                </p>

            </div>

        </div>
    );
}

export default AdminLogin;
