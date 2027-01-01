import { useState } from "react";
import AuthPage from "./components/AuthPage.jsx";
import AdminLogin from "./components/AdminLogin.jsx";
import UserDashboard from "./components/UserDashboard.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";

export default function App() {
  const [view, setView] = useState("user-auth"); // user-auth | admin-auth | user-dash | admin-dash
  const [token, setToken] = useState(() => localStorage.getItem("pizza_token") || "");
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("pizza_user") || "null");
    } catch {
      return null;
    }
  });

  const effectiveView =
    user && token ? (user.role === "admin" ? "admin-dash" : "user-dash") : view;

  function handleAuthSuccess(newToken, userData) {
    localStorage.setItem("pizza_token", newToken);
    localStorage.setItem("pizza_user", JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
    setView(userData.role === "admin" ? "admin-dash" : "user-dash");
  }

  function handleLogout() {
    localStorage.removeItem("pizza_token");
    localStorage.removeItem("pizza_user");
    setToken("");
    setUser(null);
    setView("user-auth");
  }

  return (
    <div>
      <header className="topbar">
        <div className="brand">
          Pizza<span>Craft</span>
        </div>
        <div className="nav-actions">
          {!user ? (
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setView("user-auth")}>
                Customer Portal
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setView("admin-auth")}>
                Admin Portal
              </button>
            </>
          ) : (
            <>
              <span style={{ fontSize: "0.85rem", color: "#d4d4d8" }}>
                {user.name} ({user.role})
              </span>
              <button type="button" className="btn btn-ghost" onClick={handleLogout}>
                Logout
              </button>
            </>
          )}
        </div>
      </header>

      <main className="container">
        {effectiveView === "user-auth" && <AuthPage onSuccess={handleAuthSuccess} />}
        {effectiveView === "admin-auth" && <AdminLogin onSuccess={handleAuthSuccess} />}
        {effectiveView === "user-dash" && <UserDashboard token={token} user={user} />}
        {effectiveView === "admin-dash" && <AdminDashboard token={token} />}
      </main>
    </div>
  );
}
