import { useEffect, useState } from "react";
import { apiRequest } from "./api";
import AuthPage from "./components/AuthPage.jsx";
import AdminLogin from "./components/AdminLogin.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";

const PIZZA_IMAGES = {
  "var-margherita": "/images/f1.png",
  "var-farmhouse": "/images/f3.png",
  "var-arrabbiata": "/images/f6.png",
  "var-pesto": "/images/f1.png",
  "var-alfredo": "/images/f3.png",
  "var-bbq": "/images/f6.png",
};

const ORDER_STAGES = ["Order Received", "In Kitchen", "Sent to Delivery"];

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("pizza_token") || "");
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("pizza_user") || "null");
    } catch {
      return null;
    }
  });

  const [varieties, setVarieties] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [orders, setOrders] = useState([]);
  const [menuFilter, setMenuFilter] = useState("All");

  // Custom Builder State
  const [step, setStep] = useState(1);
  const [baseId, setBaseId] = useState("");
  const [sauceId, setSauceId] = useState("");
  const [cheeseId, setCheeseId] = useState("");
  const [vegIds, setVegIds] = useState([]);

  // Modals & Notices
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState("customer"); // customer | admin
  const [authNotice, setAuthNotice] = useState("");
  const [pendingOrder, setPendingOrder] = useState(null);
  const [razorpayModal, setRazorpayModal] = useState(null);
  const [checkoutOrder, setCheckoutOrder] = useState(null);
  const [completedOrderModal, setCompletedOrderModal] = useState(null);
  const [orderNotice, setOrderNotice] = useState("");

  async function loadPublicMenu() {
    try {
      const res = await apiRequest("/api/menu");
      setVarieties(res.varieties || []);
      setIngredients(res.ingredients || []);
    } catch {
      // ignore if backend not started yet
    }
  }

  async function loadMyOrders(activeToken) {
    if (!activeToken) return;
    try {
      const res = await apiRequest("/api/orders/my", {}, activeToken);
      setOrders(res.orders || []);
    } catch {
      // ignore transient poll errors
    }
  }

  useEffect(() => {
    loadPublicMenu();
  }, []);

  useEffect(() => {
    if (user?.role === "user" && token) {
      loadMyOrders(token);
      const timer = setInterval(() => loadMyOrders(token), 3000);
      return () => clearInterval(timer);
    }
  }, [user, token]);

  function handleAuthSuccess(newToken, userData) {
    localStorage.setItem("pizza_token", newToken);
    localStorage.setItem("pizza_user", JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
    setAuthModalOpen(false);
    setAuthNotice("");

    if (userData.role === "user" && pendingOrder) {
      const next = pendingOrder;
      setPendingOrder(null);
      launchRazorpay(next.summary, next.selection, next.totalAmount, next.ingredientIds, newToken);
    }
  }

  function handleLogout() {
    localStorage.removeItem("pizza_token");
    localStorage.removeItem("pizza_user");
    setToken("");
    setUser(null);
    setOrders([]);
  }

  async function launchRazorpay(summary, selection, totalAmount, ingredientIds, activeToken = token) {
    const rzp = await apiRequest(
      "/api/orders/create-razorpay-order",
      { method: "POST", body: JSON.stringify({ amount: totalAmount }) },
      activeToken
    );
    setCheckoutOrder({ summary, selection, totalAmount, ingredientIds });
    setRazorpayModal(rzp);
  }

  function handleOrderAttempt(summary, selection, totalAmount, ingredientIds) {
    if (!user || !token) {
      setPendingOrder({ summary, selection, totalAmount, ingredientIds });
      setAuthTab("customer");
      setAuthNotice("Please sign in or register to complete your order.");
      setAuthModalOpen(true);
      return;
    }
    if (user.role === "admin") {
      setOrderNotice("Switch to a customer account to place orders.");
      return;
    }
    launchRazorpay(summary, selection, totalAmount, ingredientIds);
  }

  async function confirmRazorpaySuccess() {
    if (!checkoutOrder || !razorpayModal) return;
    const paymentId = `pay_test_${Date.now().toString().slice(-6)}`;
    const res = await apiRequest(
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
    setCompletedOrderModal(res.order);
    setOrderNotice("Order Completed! Your order has been sent to the kitchen.");
    loadMyOrders(token);
  }

  const byCategory = (cat) => ingredients.filter((i) => i.category === cat);
  const findItem = (id) => ingredients.find((i) => i.id === id);

  const customTotal =
    (findItem(baseId)?.price || 0) +
    (findItem(sauceId)?.price || 0) +
    (findItem(cheeseId)?.price || 0) +
    vegIds.reduce((sum, id) => sum + (findItem(id)?.price || 0), 0);

  const filteredVarieties =
    menuFilter === "All"
      ? varieties
      : varieties.filter((v) => v.tag === menuFilter);

  // If signed in as Admin, show the Admin Panel below the header
  if (user?.role === "admin" && token) {
    return (
      <div>
        <div className="hero-area" style={{ minHeight: "auto" }}>
          <header className="navbar">
            <div className="container nav-inner">
              <a href="#top" className="brand">PizzaCraft</a>
              <div className="nav-right">
                <span style={{ fontSize: "0.86rem", color: "#e4e4e7" }}>Kitchen Admin</span>
                <button type="button" className="btn-gold" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            </div>
          </header>
        </div>
        <main className="container portal-section">
          <AdminDashboard token={token} />
        </main>
      </div>
    );
  }

  return (
    <div id="top">
      {/* Hero + Navbar (Feane Style) */}
      <div className="hero-area">
        <div className="hero-bg">
          <img src="/images/hero-pizza.jpg" alt="Wood-Fired Artisan Pizza and Chilled Cola" />
        </div>

        <header className="navbar">
          <div className="container nav-inner">
            <a href="#top" className="brand">PizzaCraft</a>

            <ul className="nav-links">
              <li><a href="#top">Home</a></li>
              <li><a href="#menu">Menu</a></li>
              <li><a href="#builder">Custom Pizza</a></li>
              <li><a href="#about">About</a></li>
              {user && <li><a href="#my-orders">My Orders</a></li>}
            </ul>

            <div className="nav-right">
              <button
                type="button"
                className="user-icon-btn"
                title={user ? `Signed in as ${user.name}` : "Customer / Admin Login"}
                aria-label="Account Login"
                onClick={() => {
                  if (user) {
                    handleLogout();
                  } else {
                    setAuthNotice("");
                    setAuthModalOpen(true);
                  }
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
                </svg>
              </button>

              {user ? (
                <>
                  <a href="#my-orders" className="btn-outline" style={{ color: "#fff", borderColor: "rgba(255,255,255,0.35)" }}>
                    Orders ({orders.length})
                  </a>
                  <button type="button" className="btn-gold" onClick={handleLogout}>
                    Logout ({user.name.split(" ")[0]})
                  </button>
                </>
              ) : (
                <a href="#menu" className="btn-gold">Order Online</a>
              )}
            </div>
          </div>
        </header>

        <section className="hero-body">
          <div className="container">
            <div className="hero-copy">
              <h1>Wood-Fired Artisan Pizzas</h1>
              <p>
                Hand-stretched dough, San Marzano tomatoes, and fresh mozzarella baked to order—or craft your own signature pizza in 4 simple steps with live kitchen tracking.
              </p>
              <a href="#builder" className="btn-gold">Build Your Pizza</a>
            </div>
          </div>
        </section>
      </div>

      {/* Special Offers */}
      <section className="offer-section">
        <div className="container offer-grid">
          <article className="offer-card">
            <div className="offer-img">
              <img src="/images/f1.png" alt="Custom Pizza Offer" />
            </div>
            <div className="offer-info">
              <h3>Custom Pizza Fest</h3>
              <div className="discount">20% <span>Off</span></div>
              <a href="#builder" className="btn-gold">Customize Now</a>
            </div>
          </article>
          <article className="offer-card">
            <div className="offer-img">
              <img src="/images/f3.png" alt="Chef Signature Offer" />
            </div>
            <div className="offer-info">
              <h3>Chef&apos;s Signature</h3>
              <div className="discount">15% <span>Off</span></div>
              <a href="#menu" className="btn-gold">Order Signature</a>
            </div>
          </article>
        </div>
      </section>

      {/* Filterable Pizza Menu */}
      <section id="menu" className="menu-section">
        <div className="container">
          <div className="section-heading">
            <h2>Our Menu</h2>
          </div>

          {orderNotice && (
            <p className="msg-ok" style={{ textAlign: "center", marginBottom: "1rem" }}>{orderNotice}</p>
          )}

          <div className="filter-pills">
            {["All", "Signature", "Bestseller", "Spicy", "Chef's Pick"].map((tab) => (
              <button
                key={tab}
                type="button"
                className={`filter-pill ${menuFilter === tab ? "active" : ""}`}
                onClick={() => setMenuFilter(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="menu-grid">
            {filteredVarieties.map((pizza) => (
              <article key={pizza.id} className="menu-card">
                <div className="menu-img-box">
                  <img src={PIZZA_IMAGES[pizza.id] || "/images/f1.png"} alt={pizza.name} />
                </div>
                <div className="menu-body">
                  <div>
                    <h3>{pizza.name}</h3>
                    <p>{pizza.description}</p>
                  </div>
                  <div className="menu-footer">
                    <span className="menu-price">&#8377;{pizza.price}</span>
                    <button
                      type="button"
                      className="cart-circle-btn"
                      title="Order Pizza"
                      aria-label={`Order ${pizza.name}`}
                      onClick={() =>
                        handleOrderAttempt(
                          pizza.name,
                          { type: "Variety", pizza: pizza.name },
                          pizza.price,
                          pizza.ingredients
                        )
                      }
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2zM7.17 14.75l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 20 4H5.21l-.94-2H1v2h2l3.6 7.59-1.35 2.45C4.52 15.37 5.48 17 7 17h12v-2H7.42c-.14 0-.25-.11-.25-.25z" />
                      </svg>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4-Step Custom Pizza Builder */}
      <section id="builder" className="builder-section">
        <div className="container">
          <div className="section-heading">
            <h2>Build Your Own Pizza</h2>
          </div>

          <div className="builder-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
              <div>
                <strong>
                  Step {step} of 5 &mdash;{" "}
                  {step === 1 && "Choose a Pizza Base (5 options)"}
                  {step === 2 && "Choose a Sauce (5 options)"}
                  {step === 3 && "Choose a Cheese Type"}
                  {step === 4 && "Choose Vegetables (Multi-select)"}
                  {step === 5 && "Order Summary"}
                </strong>
              </div>
              <strong>Total: &#8377;{customTotal}</strong>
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
                    <span style={{ fontSize: "0.82rem", color: "#64748b" }}>&#8377;{item.price} &middot; {item.stock} left</span>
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
                    <span style={{ fontSize: "0.82rem", color: "#64748b" }}>&#8377;{item.price} &middot; {item.stock} left</span>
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
                    <span style={{ fontSize: "0.82rem", color: "#64748b" }}>&#8377;{item.price} &middot; {item.stock} left</span>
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
                    onClick={() =>
                      setVegIds((prev) =>
                        prev.includes(item.id) ? prev.filter((v) => v !== item.id) : [...prev, item.id]
                      )
                    }
                  >
                    <strong>{item.name}</strong>
                    <span style={{ fontSize: "0.82rem", color: "#64748b" }}>+&#8377;{item.price}</span>
                  </button>
                ))}
              </div>
            )}

            {step === 5 && (
              <div style={{ background: "#fafafa", border: "1px solid #e4e4e7", borderRadius: "10px", padding: "1rem", margin: "1rem 0" }}>
                <p><strong>Base:</strong> {findItem(baseId)?.name}</p>
                <p><strong>Sauce:</strong> {findItem(sauceId)?.name}</p>
                <p><strong>Cheese:</strong> {findItem(cheeseId)?.name}</p>
                <p><strong>Vegetables:</strong> {vegIds.length ? vegIds.map((id) => findItem(id)?.name).join(", ") : "None"}</p>
              </div>
            )}

            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
              {step > 1 && (
                <button type="button" className="btn-outline" onClick={() => setStep((s) => s - 1)}>
                  Back
                </button>
              )}
              {step < 5 ? (
                <button
                  type="button"
                  className="btn-dark"
                  disabled={(step === 1 && !baseId) || (step === 2 && !sauceId) || (step === 3 && !cheeseId)}
                  onClick={() => setStep((s) => s + 1)}
                >
                  Next Step
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-gold"
                  onClick={() =>
                    handleOrderAttempt(
                      `Custom Pizza (${findItem(baseId)?.name}, ${findItem(sauceId)?.name}, ${findItem(cheeseId)?.name})`,
                      { baseId, sauceId, cheeseId, vegIds },
                      customTotal,
                      [baseId, sauceId, cheeseId, ...vegIds]
                    )
                  }
                >
                  Checkout with Razorpay
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Live & Past Orders Section (visible when logged in as customer) */}
      {user && (
        <section id="my-orders" className="portal-section">
          <div className="container" style={{ display: "grid", gap: "1.5rem" }}>
            <div className="card">
              <h2 style={{ fontSize: "2rem", marginBottom: "0.75rem" }}>
                Active Orders ({orders.filter((o) => o.status !== "Sent to Delivery").length})
              </h2>
              {orders.filter((o) => o.status !== "Sent to Delivery").length === 0 ? (
                <p style={{ color: "#64748b" }}>No active orders in the kitchen right now.</p>
              ) : (
                <div style={{ display: "grid", gap: "0.85rem" }}>
                  {orders
                    .filter((o) => o.status !== "Sent to Delivery")
                    .map((ord) => (
                      <div key={ord.id} style={{ border: "1px solid #e4e4e7", borderRadius: "10px", padding: "1rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                          <strong>{ord.id} &mdash; {ord.itemsSummary}</strong>
                          <span>&#8377;{ord.totalAmount} &middot; {ord.paymentStatus}</span>
                        </div>
                        <p style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "0.25rem" }}>
                          Placed: {new Date(ord.createdAt).toLocaleString()} &middot; Payment ID: {ord.paymentId}
                        </p>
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
            </div>

            <div className="card">
              <h2 style={{ fontSize: "2rem", marginBottom: "0.75rem" }}>
                Past Orders ({orders.filter((o) => o.status === "Sent to Delivery").length})
              </h2>
              {orders.filter((o) => o.status === "Sent to Delivery").length === 0 ? (
                <p style={{ color: "#64748b" }}>Completed and delivered orders will appear here.</p>
              ) : (
                <div style={{ display: "grid", gap: "0.85rem" }}>
                  {orders
                    .filter((o) => o.status === "Sent to Delivery")
                    .map((ord) => (
                      <div key={ord.id} style={{ border: "1px solid #e4e4e7", borderRadius: "10px", padding: "1rem", background: "#fafafa" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                          <strong>{ord.id} &mdash; {ord.itemsSummary}</strong>
                          <span className="badge badge-ok">Sent to Delivery</span>
                        </div>
                        <p style={{ fontSize: "0.82rem", color: "#64748b", marginTop: "0.3rem" }}>
                          &#8377;{ord.totalAmount} &middot; {new Date(ord.createdAt).toLocaleString()} &middot; Payment ID: {ord.paymentId}
                        </p>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* About Section */}
      <section id="about" className="about-section">
        <div className="container about-grid">
          <div className="about-img">
            <img src="/images/about-pizza.jpg" alt="Exploded Artisan Pizza" />
          </div>
          <div className="about-copy">
            <h2>We Are PizzaCraft</h2>
            <p>
              Every crust is cold-fermented for 48 hours and topped with hand-crushed San Marzano tomatoes and farm-fresh vegetables. Sign in via the top-right account icon to place orders, track kitchen progress in real time, or manage inventory as Kitchen Admin.
            </p>
            <a href="#menu" className="btn-gold">Explore Menu</a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <h4>Contact Us</h4>
              <p>Ahmedabad, Gujarat</p>
              <p>orders@pizzacraft.local</p>
            </div>
            <div>
              <h4>PizzaCraft</h4>
              <p>Full-Stack MERN + Razorpay Test Mode Platform</p>
            </div>
            <div>
              <h4>Opening Hours</h4>
              <p>Everyday: 10:00 AM &ndash; 11:00 PM</p>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2027 PizzaCraft &middot; Built by Dhvanit Shah</p>
          </div>
        </div>
      </footer>

      {/* Customer / Admin Login Modal */}
      {authModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-box">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <strong style={{ fontSize: "1.05rem" }}>Account Access</strong>
              <button type="button" className="btn-outline" style={{ padding: "0.3rem 0.75rem" }} onClick={() => setAuthModalOpen(false)}>
                Close
              </button>
            </div>

            {authNotice && <p className="msg-err">{authNotice}</p>}

            <div className="tabs">
              <button
                type="button"
                className={`tab-btn ${authTab === "customer" ? "active" : ""}`}
                onClick={() => setAuthTab("customer")}
              >
                Customer
              </button>
              <button
                type="button"
                className={`tab-btn ${authTab === "admin" ? "active" : ""}`}
                onClick={() => setAuthTab("admin")}
              >
                Admin
              </button>
            </div>

            {authTab === "customer" ? (
              <AuthPage onSuccess={handleAuthSuccess} />
            ) : (
              <AdminLogin onSuccess={handleAuthSuccess} />
            )}
          </div>
        </div>
      )}

      {/* Razorpay Test Checkout Modal */}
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
              <button type="button" className="btn-outline" onClick={() => setRazorpayModal(null)}>
                Cancel
              </button>
              <button type="button" className="btn-gold" style={{ flex: 1 }} onClick={confirmRazorpaySuccess}>
                Success (Confirm Test Payment)
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Order Completed Confirmation Modal */}
      {completedOrderModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-box" style={{ textAlign: "center" }}>
            <span className="badge badge-ok" style={{ marginBottom: "0.75rem" }}>Payment Successful</span>
            <h3 style={{ fontSize: "1.45rem", marginBottom: "0.4rem" }}>Order Completed!</h3>
            <p style={{ fontSize: "0.9rem", color: "#64748b", marginBottom: "1rem" }}>
              Your order <strong>{completedOrderModal.id}</strong> has been confirmed and sent to the kitchen.
            </p>
            <div style={{ background: "#fafafa", border: "1px solid #e4e4e7", borderRadius: "10px", padding: "0.9rem", textAlign: "left", fontSize: "0.88rem", marginBottom: "1.25rem" }}>
              <p><strong>Item:</strong> {completedOrderModal.itemsSummary}</p>
              <p><strong>Amount Paid:</strong> &#8377;{completedOrderModal.totalAmount}</p>
              <p><strong>Payment ID:</strong> {completedOrderModal.paymentId}</p>
              <p><strong>Status:</strong> {completedOrderModal.status}</p>
            </div>
            <div style={{ display: "flex", gap: "0.75rem" }}>
              <button type="button" className="btn-outline" onClick={() => setCompletedOrderModal(null)}>
                Close
              </button>
              <a
                href="#my-orders"
                className="btn-gold"
                style={{ flex: 1 }}
                onClick={() => setCompletedOrderModal(null)}
              >
                View My Orders
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
