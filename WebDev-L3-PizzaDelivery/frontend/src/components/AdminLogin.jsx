import { useState } from "react";
import { apiRequest } from "../api";

export default function AdminLogin({ onSuccess }) {
  const [email, setEmail] = useState("admin@pizzacraft.local");
  const [password, setPassword] = useState("Admin@123");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await apiRequest("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      onSuccess(res.token, res.admin);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card auth-wrap">
      <span className="badge" style={{ marginBottom: "0.75rem" }}>Kitchen Admin Only</span>
      <h2 style={{ marginBottom: "0.35rem" }}>Admin Sign In</h2>
      <p style={{ fontSize: "0.86rem", color: "#64748b", marginBottom: "1.25rem" }}>
        Separate admin portal for inventory and order management (not accessible via user registration).
      </p>

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Admin Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label>Admin Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>

        {error && <p className="msg-err">{error}</p>}

        <button type="submit" className="btn btn-dark" style={{ width: "100%" }}>
          Sign In to Kitchen Panel
        </button>
      </form>
    </div>
  );
}
