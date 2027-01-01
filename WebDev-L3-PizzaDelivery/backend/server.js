require("dotenv").config();

const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const cors = require("cors");
const cron = require("node-cron");
const express = require("express");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const store = require("./data/store");

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "oibsip-dev-jwt-secret";
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@pizzacraft.local").toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@123";
const DEFAULT_THRESHOLD = Number(process.env.STOCK_THRESHOLD) || 20;

app.use(cors());
app.use(express.json());

// Nodemailer transporter (falls back to console log if SMTP_HOST is not configured)
let transporter = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendEmail({ to, subject, text }) {
  if (transporter) {
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to,
      subject,
      text,
    });
  } else {
    console.log(`[Email Preview] To: ${to} | Subject: ${subject}\n${text}`);
  }
}

function authMiddleware(role = null) {
  return (req, res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: "Authorization token required." });

    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (role && payload.role !== role) {
        return res.status(403).json({ error: "Forbidden for this role." });
      }
      req.user = payload;
      next();
    } catch {
      return res.status(401).json({ error: "Invalid or expired token." });
    }
  };
}

// Low-stock check helper (used by both order decrement and node-cron)
const alertLog = [];
async function checkLowStockAndNotify() {
  const inventory = await store.getInventory();
  const lowItems = inventory.filter((item) => item.stock < (item.threshold || DEFAULT_THRESHOLD));
  if (lowItems.length === 0) return [];

  const summary = lowItems.map((i) => `${i.name} (${i.category}): ${i.stock} left`).join("\n");
  await sendEmail({
    to: ADMIN_EMAIL,
    subject: `[PizzaCraft Alert] Low Inventory Warning (${lowItems.length} items)`,
    text: `The following inventory items are below threshold:\n\n${summary}`,
  });

  alertLog.unshift({
    timestamp: new Date().toISOString(),
    items: lowItems.map((i) => ({ id: i.id, name: i.name, stock: i.stock })),
  });
  if (alertLog.length > 10) alertLog.pop();
  return lowItems;
}

// Scheduled job: check inventory every 15 minutes
cron.schedule("*/15 * * * *", () => {
  checkLowStockAndNotify().catch((err) => console.error("Cron error:", err));
});

// --- Health & Catalog ---
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, database: store.isMongo() ? "MongoDB" : "Local JSON Fallback" });
});

app.get("/api/menu", async (_req, res) => {
  const inventory = await store.getInventory();
  res.json({
    varieties: store.PIZZA_VARIETIES,
    ingredients: inventory,
  });
});

// --- User Auth ---
app.post("/api/auth/register", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email, and password are required." });
  }
  if (password.length < 8 || !/\d/.test(password)) {
    return res.status(400).json({ error: "Password must be at least 8 characters and include a number." });
  }

  const existing = await store.findUserByEmail(email);
  if (existing) {
    return res.status(409).json({ error: "An account with this email already exists." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const verifyToken = crypto.randomBytes(16).toString("hex");

  await store.createUser({
    name,
    email,
    passwordHash,
    role: "user",
    verified: false,
    verifyToken,
    createdAt: new Date().toISOString(),
  });

  await sendEmail({
    to: email,
    subject: "Verify your PizzaCraft account",
    text: `Hello ${name},\n\nYour email verification token is: ${verifyToken}\n`,
  });

  return res.status(201).json({
    message: "Registration successful. Please verify your email before signing in.",
    verifyTokenPreview: verifyToken,
  });
});

app.post("/api/auth/verify-email", async (req, res) => {
  const token = String(req.body.token || "").trim();
  if (!token) return res.status(400).json({ error: "Verification token is required." });

  const user = await store.findUserByVerifyToken(token);
  if (!user) return res.status(400).json({ error: "Invalid verification token." });

  await store.updateUser(user.email, { verified: true, verifyToken: null });
  return res.json({ message: "Email verified! You can now log in." });
});

app.post("/api/auth/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  const user = await store.findUserByEmail(email);
  if (!user || user.role !== "user") {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  if (!user.verified) {
    return res.status(403).json({ error: "Please verify your email address first." });
  }

  const token = jwt.sign({ id: user.id, email: user.email, name: user.name, role: "user" }, JWT_SECRET, {
    expiresIn: "24h",
  });

  return res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: "user" },
  });
});

app.post("/api/auth/forgot-password", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const user = await store.findUserByEmail(email);
  if (!user) {
    return res.json({ message: "If an account exists, a reset token has been sent." });
  }

  const resetToken = crypto.randomBytes(12).toString("hex");
  await store.updateUser(email, {
    resetToken,
    resetExpires: Date.now() + 1000 * 60 * 30,
  });

  await sendEmail({
    to: email,
    subject: "PizzaCraft Password Reset",
    text: `Use this reset token to set a new password: ${resetToken}`,
  });

  return res.json({
    message: "Password reset token generated.",
    resetTokenPreview: resetToken,
  });
});

app.post("/api/auth/reset-password", async (req, res) => {
  const token = String(req.body.token || "").trim();
  const newPassword = String(req.body.newPassword || "");

  if (!token || newPassword.length < 8 || !/\d/.test(newPassword)) {
    return res.status(400).json({ error: "Valid token and password (8+ chars, 1+ number) required." });
  }

  const user = await store.findUserByResetToken(token);
  if (!user || !user.resetExpires || user.resetExpires < Date.now()) {
    return res.status(400).json({ error: "Invalid or expired reset token." });
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await store.updateUser(user.email, { passwordHash, resetToken: null, resetExpires: null });
  return res.json({ message: "Password updated successfully. You can now log in." });
});

// --- Separate Admin Login ---
app.post("/api/admin/login", (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Invalid admin credentials." });
  }

  const token = jwt.sign({ id: "admin", email: ADMIN_EMAIL, name: "Kitchen Admin", role: "admin" }, JWT_SECRET, {
    expiresIn: "24h",
  });

  return res.json({
    token,
    admin: { email: ADMIN_EMAIL, name: "Kitchen Admin", role: "admin" },
  });
});

// --- User Orders & Razorpay Test Mode ---
app.post("/api/orders/create-razorpay-order", authMiddleware("user"), (req, res) => {
  const amount = Number(req.body.amount) || 0;
  res.json({
    razorpayOrderId: `order_test_${crypto.randomBytes(6).toString("hex")}`,
    amount: Math.round(amount * 100),
    currency: "INR",
    keyId: process.env.RAZORPAY_KEY_ID || "rzp_test_demo_key",
  });
});

app.post("/api/orders", authMiddleware("user"), async (req, res) => {
  const { itemsSummary, selection, totalAmount, paymentId, ingredientIds } = req.body;
  if (!itemsSummary || !totalAmount || !paymentId) {
    return res.status(400).json({ error: "Missing order or payment details." });
  }

  const order = await store.createOrder({
    userId: req.user.id,
    userEmail: req.user.email,
    userName: req.user.name,
    itemsSummary,
    selection: selection || {},
    totalAmount: Number(totalAmount),
    paymentId,
    paymentStatus: "Paid (Razorpay Test)",
    status: "Order Received",
  });

  if (Array.isArray(ingredientIds) && ingredientIds.length > 0) {
    await store.decrementInventory(ingredientIds);
    await checkLowStockAndNotify();
  }

  return res.status(201).json({ order });
});

app.get("/api/orders/my", authMiddleware("user"), async (req, res) => {
  const orders = await store.getOrdersByUser(req.user.id);
  res.json({ orders });
});

// --- Admin Inventory & Order Management ---
app.get("/api/admin/dashboard", authMiddleware("admin"), async (_req, res) => {
  const [inventory, orders] = await Promise.all([store.getInventory(), store.getAllOrders()]);
  res.json({ inventory, orders, alertLog });
});

app.patch("/api/admin/inventory/:id", authMiddleware("admin"), async (req, res) => {
  const updated = await store.updateInventoryStock(req.params.id, req.body.stock, req.body.threshold);
  if (!updated) return res.status(404).json({ error: "Inventory item not found." });
  await checkLowStockAndNotify();
  res.json({ item: updated });
});

app.patch("/api/admin/orders/:id/status", authMiddleware("admin"), async (req, res) => {
  const allowed = ["Order Received", "In Kitchen", "Sent to Delivery"];
  if (!allowed.includes(req.body.status)) {
    return res.status(400).json({ error: "Invalid order status." });
  }
  const updated = await store.updateOrderStatus(req.params.id, req.body.status);
  if (!updated) return res.status(404).json({ error: "Order not found." });
  res.json({ order: updated });
});

store.initStore().then(() => {
  app.listen(PORT, () => {
    console.log(`PizzaCraft backend running on http://localhost:${PORT}`);
  });
});
