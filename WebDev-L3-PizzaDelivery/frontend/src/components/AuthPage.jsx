import { useState } from "react";
import { apiRequest } from "../api";

export default function AuthPage({ onSuccess }) {
  const [mode, setMode] = useState("login"); // login | register | verify | forgot | reset
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setInfo("");

    try {
      if (mode === "login") {
        const res = await apiRequest("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        onSuccess(res.token, res.user);
      } else if (mode === "register") {
        const res = await apiRequest("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({ name, email, password }),
        });
        setTokenInput(res.verifyTokenPreview || "");
        setInfo(`${res.message} Verification token: ${res.verifyTokenPreview}`);
        setMode("verify");
      } else if (mode === "verify") {
        const res = await apiRequest("/api/auth/verify-email", {
          method: "POST",
          body: JSON.stringify({ token: tokenInput }),
        });
        setInfo(res.message);
        setMode("login");
      } else if (mode === "forgot") {
        const res = await apiRequest("/api/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email }),
        });
        setTokenInput(res.resetTokenPreview || "");
        setInfo(
          res.resetTokenPreview
            ? `Reset token: ${res.resetTokenPreview}`
            : res.message
        );
        setMode("reset");
      } else if (mode === "reset") {
        const res = await apiRequest("/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({ token: tokenInput, newPassword: password }),
        });
        setInfo(res.message);
        setPassword("");
        setMode("login");
      }
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card auth-wrap">
      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${mode === "login" ? "active" : ""}`}
          onClick={() => { setMode("login"); setError(""); }}
        >
          Login
        </button>
        <button
          type="button"
          className={`tab-btn ${mode === "register" ? "active" : ""}`}
          onClick={() => { setMode("register"); setError(""); }}
        >
          Register
        </button>
        <button
          type="button"
          className={`tab-btn ${mode === "verify" ? "active" : ""}`}
          onClick={() => { setMode("verify"); setError(""); }}
        >
          Verify Email
        </button>
      </div>

      <h2 style={{ marginBottom: "0.35rem" }}>
        {mode === "login" && "Customer Sign In"}
        {mode === "register" && "Create Customer Account"}
        {mode === "verify" && "Verify Your Email"}
        {mode === "forgot" && "Forgot Password"}
        {mode === "reset" && "Reset Password"}
      </h2>
      <p style={{ fontSize: "0.86rem", color: "#64748b", marginBottom: "1.2rem" }}>
        {mode === "login" && "Sign in with JWT authorization to order custom pizzas."}
        {mode === "register" && "Register to receive an email verification token."}
        {mode === "verify" && "Paste the verification token sent to your email."}
        {mode === "forgot" && "Enter your registered email to receive a reset token."}
        {mode === "reset" && "Enter your reset token and choose a new password."}
      </p>

      <form onSubmit={handleSubmit}>
        {mode === "register" && (
          <div className="field">
            <label>Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Dhvanit Shah" />
          </div>
        )}

        {(mode === "login" || mode === "register" || mode === "forgot") && (
          <div className="field">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
          </div>
        )}

        {(mode === "verify" || mode === "reset") && (
          <div className="field">
            <label>{mode === "verify" ? "Verification Token" : "Reset Token"}</label>
            <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} required placeholder="Paste token" />
          </div>
        )}

        {(mode === "login" || mode === "register" || mode === "reset") && (
          <div className="field">
            <label>{mode === "reset" ? "New Password" : "Password"}</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="8+ chars, 1+ number" />
          </div>
        )}

        {error && <p className="msg-err">{error}</p>}
        {info && <p className="msg-ok">{info}</p>}

        <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
          {mode === "login" && "Sign In"}
          {mode === "register" && "Register"}
          {mode === "verify" && "Verify Email"}
          {mode === "forgot" && "Send Reset Link"}
          {mode === "reset" && "Update Password"}
        </button>
      </form>

      {mode === "login" && (
        <p style={{ marginTop: "1rem", fontSize: "0.84rem", textAlign: "center" }}>
          <button
            type="button"
            onClick={() => { setMode("forgot"); setError(""); setInfo(""); }}
            style={{ background: "none", border: "none", color: "#ea580c", fontWeight: 600, cursor: "pointer" }}
          >
            Forgot password?
          </button>
        </p>
      )}
    </div>
  );
}
