import { useEffect, useState } from "react";
import { apiRequest } from "../api";

const STATUSES = ["Order Received", "In Kitchen", "Sent to Delivery"];

export default function AdminDashboard({ token }) {
  const [inventory, setInventory] = useState([]);
  const [orders, setOrders] = useState([]);
  const [alertLog, setAlertLog] = useState([]);
  const [stockDrafts, setStockDrafts] = useState({});
  const [notice, setNotice] = useState("");

  async function loadDashboard() {
    try {
      const res = await apiRequest("/api/admin/dashboard", {}, token);
      setInventory(res.inventory || []);
      setOrders(res.orders || []);
      setAlertLog(res.alertLog || []);
    } catch {
      // ignore transient poll errors
    }
  }

  useEffect(() => {
    loadDashboard();
    const timer = setInterval(loadDashboard, 3000);
    return () => clearInterval(timer);
  }, [token]);

  async function handleStockSave(item) {
    const nextStock = stockDrafts[item.id] ?? item.stock;
    await apiRequest(
      `/api/admin/inventory/${item.id}`,
      { method: "PATCH", body: JSON.stringify({ stock: Number(nextStock), threshold: item.threshold }) },
      token
    );
    setNotice(`Updated stock for ${item.name} to ${nextStock}.`);
    loadDashboard();
  }

  async function handleOrderStatus(orderId, status) {
    await apiRequest(
      `/api/admin/orders/${orderId}/status`,
      { method: "PATCH", body: JSON.stringify({ status }) },
      token
    );
    setNotice(`Order ${orderId} updated to "${status}".`);
    loadDashboard();
  }

  return (
    <div style={{ display: "grid", gap: "2rem" }}>
      <section>
        <h1 style={{ fontSize: "1.65rem", marginBottom: "0.25rem" }}>Kitchen &amp; Inventory Admin</h1>
        <p style={{ color: "#64748b", fontSize: "0.92rem" }}>
          Manage ingredient stock levels, monitor node-cron threshold alerts, and update live order statuses.
        </p>
        {notice && <p className="msg-ok" style={{ marginTop: "0.75rem" }}>{notice}</p>}
      </section>

      {/* Incoming Orders */}
      <section className="card">
        <h2 style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>Incoming Orders ({orders.length})</h2>
        {orders.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: "0.9rem" }}>No orders yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td><strong>{ord.id}</strong></td>
                    <td>{ord.userName}<br /><small style={{ color: "#64748b" }}>{ord.userEmail}</small></td>
                    <td>{ord.itemsSummary}</td>
                    <td>&#8377;{ord.totalAmount}</td>
                    <td>
                      <select
                        value={ord.status}
                        onChange={(e) => handleOrderStatus(ord.id, e.target.value)}
                        style={{ padding: "0.4rem 0.6rem", borderRadius: "6px", border: "1px solid #d4d4d8" }}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Inventory Dashboard */}
      <section className="card">
        <h2 style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>Inventory Stock Management</h2>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>Category</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Manual Update</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((item) => {
                const isLow = item.stock < item.threshold;
                return (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td style={{ textTransform: "capitalize" }}>{item.category}</td>
                    <td>{item.stock}</td>
                    <td>
                      <span className={`badge ${isLow ? "badge-low" : "badge-ok"}`}>
                        {isLow ? `Low (< ${item.threshold})` : "Healthy"}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "0.45rem", alignItems: "center" }}>
                        <input
                          type="number"
                          min="0"
                          value={stockDrafts[item.id] ?? item.stock}
                          onChange={(e) =>
                            setStockDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          style={{ width: "75px", padding: "0.35rem 0.5rem", borderRadius: "6px", border: "1px solid #d4d4d8" }}
                        />
                        <button type="button" className="btn btn-dark" style={{ padding: "0.38rem 0.75rem" }} onClick={() => handleStockSave(item)}>
                          Save
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Automated Alert Log */}
      {alertLog.length > 0 && (
        <section className="card">
          <h2 style={{ fontSize: "1.1rem", marginBottom: "0.75rem" }}>Automated Low-Stock Email Alerts (node-cron)</h2>
          <ul style={{ listStyle: "none", display: "grid", gap: "0.5rem", fontSize: "0.86rem" }}>
            {alertLog.map((entry, idx) => (
              <li key={idx} style={{ padding: "0.6rem 0.8rem", background: "#fef2f2", borderRadius: "8px", color: "#991b1b" }}>
                <strong>{new Date(entry.timestamp).toLocaleString()}:</strong>{" "}
                {entry.items.map((i) => `${i.name} (${i.stock})`).join(", ")}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
