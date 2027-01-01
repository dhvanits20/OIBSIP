import { useEffect, useState } from "react";
import { apiRequest } from "../api";

const ORDER_STAGES = ["Order Received", "In Kitchen", "Sent to Delivery"];

export default function UserDashboard({ token, user }) {
  const [varieties, setVarieties] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [orders, setOrders] = useState([]);
  const [step, setStep] = useState(1); // 1: Base, 2: Sauce, 3: Cheese, 4: Veggies, 5: Summary

  const [baseId, setBaseId] = useState("");
  const [sauceId, setSauceId] = useState("");
  const [cheeseId, setCheeseId] = useState("");
  const [vegIds, setVegIds] = useState([]);

  const [checkoutOrder, setCheckoutOrder] = useState(null);
  const [razorpayModal, setRazorpayModal] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");

  async function loadMenuAndOrders() {
    try {
      const [menuRes, ordersRes] = await Promise.all([
        apiRequest("/api/menu"),
        apiRequest("/api/orders/my", {}, token),
      ]);
      setVarieties(menuRes.varieties || []);
      setIngredients(menuRes.ingredients || []);
      setOrders(ordersRes.orders || []);
    } catch {
      // ignore transient poll errors
    }
  }

  useEffect(() => {
    loadMenuAndOrders();
    const timer = setInterval(loadMenuAndOrders, 3000);
    return () => clearInterval(timer);
  }, [token]);

  const byCategory = (cat) => ingredients.filter((i) => i.category === cat);
  const findItem = (id) => ingredients.find((i) => i.id === id);

  const customTotal =
    (findItem(baseId)?.price || 0) +
    (findItem(sauceId)?.price || 0) +
    (findItem(cheeseId)?.price || 0) +
    vegIds.reduce((sum, id) => sum + (findItem(id)?.price || 0), 0);

  function toggleVeg(id) {
    setVegIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  }

  async function startCheckout(summary, selection, totalAmount, ingredientIds) {
    setStatusMsg("");
    const rzp = await apiRequest(
      "/api/orders/create-razorpay-order",
      { method: "POST", body: JSON.stringify({ amount: totalAmount }) },
      token
    );
    setCheckoutOrder({ summary, selection, totalAmount, ingredientIds });
    setRazorpayModal(rzp);
  }

  async function confirmRazorpaySuccess() {
    if (!checkoutOrder || !razorpayModal) return;
    const paymentId = `pay_test_${Date.now().toString().slice(-6)}`;
    await apiRequest(
      "/api/orders",
      {
        method: "POST",
        body: JSON.stringify({
          itemsSummary: checkoutOrder.summary,
          selection: checkoutOrder.selection,
          totalAmount: checkoutOrder.totalAmount,
          paymentId,
          ingredientIds: checkoutOrder.ingredientIds,
        }),
      },
      token
    );
    setRazorpayModal(null);
    setCheckoutOrder(null);
    setStep(1);
    setBaseId("");
    setSauceId("");
    setCheeseId("");
    setVegIds([]);
    setStatusMsg("Payment confirmed! Your order is now live in the kitchen.");
    loadMenuAndOrders();
  }

  return (
    <div style={{ display: "grid", gap: "2rem" }}>
      <section>
        <h1 style={{ fontSize: "1.65rem", marginBottom: "0.25rem" }}>Welcome, {user.name}</h1>
        <p style={{ color: "#64748b", fontSize: "0.92rem" }}>
          Pick a signature variety, build your own custom pizza, and track live kitchen updates.
        </p>
        {statusMsg && <p className="msg-ok" style={{ marginTop: "0.75rem" }}>{statusMsg}</p>}
      </section>

      {/* Signature Pizza Varieties */}
      <section>
        <h2 style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>Signature Pizza Varieties</h2>
        <div className="grid-3">
          {varieties.map((pizza) => (
            <article key={pizza.id} className="card variety-card">
              <div>
                <span className="badge" style={{ marginBottom: "0.5rem" }}>{pizza.tag}</span>
                <h3 style={{ fontSize: "1.05rem", marginBottom: "0.35rem" }}>{pizza.name}</h3>
                <p style={{ fontSize: "0.86rem", color: "#64748b" }}>{pizza.description}</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "0.65rem", borderTop: "1px solid #e4e4e7" }}>
                <strong>&#8377;{pizza.price}</strong>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    startCheckout(
                      pizza.name,
                      { type: "Variety", pizza: pizza.name },
                      pizza.price,
                      pizza.ingredients
                    )
                  }
                >
                  Order Now
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Custom 4-Step Pizza Builder */}
      <section className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
          <div>
            <h2 style={{ fontSize: "1.2rem" }}>Custom Pizza Builder</h2>
            <p style={{ fontSize: "0.86rem", color: "#64748b" }}>
              Step {step} of 5 &mdash; {step === 1 && "Choose a Pizza Base (5 options)"}
              {step === 2 && "Choose a Sauce (5 options)"}
              {step === 3 && "Choose a Cheese Type"}
              {step === 4 && "Choose Vegetables (Multi-select)"}
              {step === 5 && "Order Summary"}
            </p>
          </div>
          <strong>Running Total: &#8377;{customTotal}</strong>
        </div>

        {step === 1 && (
          <div className="option-grid">
            {byCategory("base").map((item) => (
              <button
                key={item.id}
                type="button"
                className={`option-btn ${baseId === item.id ? "selected" : ""}`}
                onClick={() => setBaseId(item.id)}
              >
                <strong>{item.name}</strong>
                <span style={{ fontSize: "0.82rem", color: "#64748b" }}>&#8377;{item.price} &middot; {item.stock} in stock</span>
              </button>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="option-grid">
            {byCategory("sauce").map((item) => (
              <button
                key={item.id}
                type="button"
                className={`option-btn ${sauceId === item.id ? "selected" : ""}`}
                onClick={() => setSauceId(item.id)}
              >
                <strong>{item.name}</strong>
                <span style={{ fontSize: "0.82rem", color: "#64748b" }}>&#8377;{item.price} &middot; {item.stock} in stock</span>
              </button>
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="option-grid">
            {byCategory("cheese").map((item) => (
              <button
                key={item.id}
                type="button"
                className={`option-btn ${cheeseId === item.id ? "selected" : ""}`}
                onClick={() => setCheeseId(item.id)}
              >
                <strong>{item.name}</strong>
                <span style={{ fontSize: "0.82rem", color: "#64748b" }}>&#8377;{item.price} &middot; {item.stock} in stock</span>
              </button>
            ))}
          </div>
        )}

        {step === 4 && (
          <div className="option-grid">
            {byCategory("vegetable").map((item) => (
              <button
                key={item.id}
                type="button"
                className={`option-btn ${vegIds.includes(item.id) ? "selected" : ""}`}
                onClick={() => toggleVeg(item.id)}
              >
                <strong>{item.name}</strong>
                <span style={{ fontSize: "0.82rem", color: "#64748b" }}>+&#8377;{item.price}</span>
              </button>
            ))}
          </div>
        )}

        {step === 5 && (
          <div style={{ background: "#fafafa", border: "1px solid #e4e4e7", borderRadius: "10px", padding: "1rem", marginBottom: "1rem" }}>
            <p><strong>Base:</strong> {findItem(baseId)?.name}</p>
            <p><strong>Sauce:</strong> {findItem(sauceId)?.name}</p>
            <p><strong>Cheese:</strong> {findItem(cheeseId)?.name}</p>
            <p><strong>Vegetables:</strong> {vegIds.length ? vegIds.map((id) => findItem(id)?.name).join(", ") : "None"}</p>
            <p style={{ marginTop: "0.5rem", fontSize: "1.05rem" }}><strong>Total Payable: &#8377;{customTotal}</strong></p>
          </div>
        )}

        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
          {step > 1 && (
            <button type="button" className="btn btn-outline" onClick={() => setStep((s) => s - 1)}>
              Back
            </button>
          )}
          {step < 5 ? (
            <button
              type="button"
              className="btn btn-dark"
              disabled={(step === 1 && !baseId) || (step === 2 && !sauceId) || (step === 3 && !cheeseId)}
              onClick={() => setStep((s) => s + 1)}
            >
              Next Step
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                startCheckout(
                  `Custom Pizza (${findItem(baseId)?.name}, ${findItem(sauceId)?.name}, ${findItem(cheeseId)?.name})`,
                  { baseId, sauceId, cheeseId, vegIds },
                  customTotal,
                  [baseId, sauceId, cheeseId, ...vegIds]
                )
              }
            >
              Proceed to Razorpay Checkout
            </button>
          )}
        </div>
      </section>

      {/* Real-time Order Tracker */}
      <section className="card">
        <h2 style={{ fontSize: "1.2rem", marginBottom: "0.9rem" }}>Your Live Orders (Auto-refreshes every 3s)</h2>
        {orders.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: "0.9rem" }}>No orders placed yet.</p>
        ) : (
          <div style={{ display: "grid", gap: "0.85rem" }}>
            {orders.map((ord) => (
              <div key={ord.id} style={{ border: "1px solid #e4e4e7", borderRadius: "10px", padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                  <strong>{ord.id} &mdash; {ord.itemsSummary}</strong>
                  <span>&#8377;{ord.totalAmount} &middot; {ord.paymentStatus}</span>
                </div>
                <div className="status-steps">
                  {ORDER_STAGES.map((stage) => (
                    <span key={stage} className={`step-pill ${ord.status === stage ? "active" : ""}`}>
                      {stage}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Razorpay Test Mode Checkout Modal */}
      {razorpayModal && checkoutOrder && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-box">
            <span className="badge" style={{ marginBottom: "0.5rem" }}>Razorpay Test Mode</span>
            <h3 style={{ marginBottom: "0.35rem" }}>Complete Payment</h3>
            <p style={{ fontSize: "0.86rem", color: "#64748b", marginBottom: "1rem" }}>
              Order ID: <code>{razorpayModal.razorpayOrderId}</code>
            </p>
            <p style={{ marginBottom: "1.25rem" }}>
              <strong>{checkoutOrder.summary}</strong>
              <br />
              Amount: <strong>&#8377;{checkoutOrder.totalAmount}</strong>
            </p>
            <div style={{ display: "flex", gap: "0.75rem" }}>
              <button type="button" className="btn btn-outline" onClick={() => setRazorpayModal(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={confirmRazorpaySuccess}>
                Success (Confirm Test Payment)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
