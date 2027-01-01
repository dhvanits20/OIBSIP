const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const mongoose = require("mongoose");

const DB_FILE = path.join(__dirname, "db.json");

const DEFAULT_INVENTORY = [
  // 5 Pizza Bases
  { id: "base-classic", category: "base", name: "Classic Hand-Tossed", price: 120, stock: 35, threshold: 20 },
  { id: "base-thin", category: "base", name: "Thin Crust Crisp", price: 130, stock: 30, threshold: 20 },
  { id: "base-pan", category: "base", name: "Deep Dish Pan", price: 150, stock: 25, threshold: 20 },
  { id: "base-wheat", category: "base", name: "Whole Wheat Artisan", price: 140, stock: 22, threshold: 20 },
  { id: "base-cheese", category: "base", name: "Cheese Burst", price: 180, stock: 18, threshold: 20 },

  // 5 Sauces
  { id: "sauce-marinara", category: "sauce", name: "San Marzano Marinara", price: 40, stock: 40, threshold: 20 },
  { id: "sauce-arrabbiata", category: "sauce", name: "Spicy Arrabbiata", price: 45, stock: 32, threshold: 20 },
  { id: "sauce-pesto", category: "sauce", name: "Basil Pesto", price: 60, stock: 28, threshold: 20 },
  { id: "sauce-alfredo", category: "sauce", name: "Roasted Garlic Alfredo", price: 55, stock: 24, threshold: 20 },
  { id: "sauce-bbq", category: "sauce", name: "Smoky Hickory BBQ", price: 50, stock: 30, threshold: 20 },

  // Cheeses
  { id: "cheese-mozzarella", category: "cheese", name: "Fresh Mozzarella", price: 70, stock: 45, threshold: 20 },
  { id: "cheese-cheddar", category: "cheese", name: "Aged Cheddar Blend", price: 80, stock: 30, threshold: 20 },
  { id: "cheese-parmesan", category: "cheese", name: "Parmigiano Reggiano", price: 95, stock: 22, threshold: 20 },
  { id: "cheese-vegan", category: "cheese", name: "Plant-Based Mozzarella", price: 90, stock: 20, threshold: 20 },

  // Vegetables
  { id: "veg-pepper", category: "vegetable", name: "Roasted Bell Peppers", price: 30, stock: 40, threshold: 20 },
  { id: "veg-onion", category: "vegetable", name: "Caramelized Red Onions", price: 25, stock: 42, threshold: 20 },
  { id: "veg-mushroom", category: "vegetable", name: "Cremini Mushrooms", price: 40, stock: 34, threshold: 20 },
  { id: "veg-olive", category: "vegetable", name: "Kalamata Olives", price: 35, stock: 36, threshold: 20 },
  { id: "veg-jalapeno", category: "vegetable", name: "Pickled Jalapenos", price: 30, stock: 38, threshold: 20 },
  { id: "veg-corn", category: "vegetable", name: "Sweet Golden Corn", price: 25, stock: 44, threshold: 20 },
];

const PIZZA_VARIETIES = [
  {
    id: "var-margherita",
    name: "Margherita Classica",
    description: "San Marzano marinara, fresh mozzarella, sweet basil, and cold-pressed olive oil.",
    price: 249,
    tag: "Signature",
    ingredients: ["base-classic", "sauce-marinara", "cheese-mozzarella"],
  },
  {
    id: "var-farmhouse",
    name: "Garden Farmhouse",
    description: "Crisp bell peppers, cremini mushrooms, red onions, and sweet corn on thin crust.",
    price: 329,
    tag: "Bestseller",
    ingredients: ["base-thin", "sauce-marinara", "cheese-mozzarella", "veg-pepper", "veg-mushroom", "veg-onion", "veg-corn"],
  },
  {
    id: "var-arrabbiata",
    name: "Fiery Arrabbiata",
    description: "Spicy arrabbiata sauce, jalapenos, kalamata olives, and aged cheddar.",
    price: 349,
    tag: "Spicy",
    ingredients: ["base-classic", "sauce-arrabbiata", "cheese-cheddar", "veg-jalapeno", "veg-olive"],
  },
  {
    id: "var-pesto",
    name: "Artisan Pesto & Mushroom",
    description: "Whole wheat crust layered with basil pesto, mushrooms, and parmigiano.",
    price: 379,
    tag: "Chef's Pick",
    ingredients: ["base-wheat", "sauce-pesto", "cheese-parmesan", "veg-mushroom", "veg-olive"],
  },
  {
    id: "var-alfredo",
    name: "Garlic Alfredo Melt",
    description: "Rich roasted garlic alfredo, cheese burst crust, sweet corn, and bell peppers.",
    price: 399,
    tag: "Indulgent",
    ingredients: ["base-cheese", "sauce-alfredo", "cheese-mozzarella", "veg-corn", "veg-pepper"],
  },
  {
    id: "var-bbq",
    name: "Smoky BBQ Harvest",
    description: "Hickory BBQ glaze, caramelized onions, jalapenos, and cheddar blend.",
    price: 359,
    tag: "Popular",
    ingredients: ["base-pan", "sauce-bbq", "cheese-cheddar", "veg-onion", "veg-jalapeno"],
  },
];

let useMongo = false;

const userSchema = new mongoose.Schema({
  id: String,
  name: String,
  email: { type: String, unique: true },
  passwordHash: String,
  role: { type: String, default: "user" },
  verified: { type: Boolean, default: false },
  verifyToken: String,
  resetToken: String,
  resetExpires: Number,
  createdAt: String,
});

const inventorySchema = new mongoose.Schema({
  id: { type: String, unique: true },
  category: String,
  name: String,
  price: Number,
  stock: Number,
  threshold: Number,
});

const orderSchema = new mongoose.Schema({
  id: { type: String, unique: true },
  userId: String,
  userEmail: String,
  userName: String,
  itemsSummary: String,
  selection: Object,
  totalAmount: Number,
  paymentId: String,
  paymentStatus: String,
  status: String,
  createdAt: String,
  updatedAt: String,
});

const UserModel = mongoose.models.User || mongoose.model("User", userSchema);
const InventoryModel = mongoose.models.Inventory || mongoose.model("Inventory", inventorySchema);
const OrderModel = mongoose.models.Order || mongoose.model("Order", orderSchema);

function readJsonDb() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = { users: [], inventory: DEFAULT_INVENTORY, orders: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

function writeJsonDb(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
}

async function initStore() {
  const uri = process.env.MONGODB_URI;
  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
      useMongo = true;
      const count = await InventoryModel.countDocuments();
      if (count === 0) {
        await InventoryModel.insertMany(DEFAULT_INVENTORY);
      }
      console.log("Connected to MongoDB");
      return;
    } catch {
      console.log("MongoDB unavailable locally — using local JSON store (backend/data/db.json)");
    }
  }
  readJsonDb();
}

module.exports = {
  initStore,
  isMongo: () => useMongo,
  PIZZA_VARIETIES,

  async findUserByEmail(email) {
    const normalized = email.toLowerCase();
    if (useMongo) return UserModel.findOne({ email: normalized }).lean();
    return readJsonDb().users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async findUserByVerifyToken(token) {
    if (useMongo) return UserModel.findOne({ verifyToken: token }).lean();
    return readJsonDb().users.find((u) => u.verifyToken === token) || null;
  },

  async findUserByResetToken(token) {
    if (useMongo) return UserModel.findOne({ resetToken: token }).lean();
    return readJsonDb().users.find((u) => u.resetToken === token) || null;
  },

  async createUser(userData) {
    const user = { id: crypto.randomUUID(), ...userData, email: userData.email.toLowerCase() };
    if (useMongo) {
      await UserModel.create(user);
      return user;
    }
    const db = readJsonDb();
    db.users.push(user);
    writeJsonDb(db);
    return user;
  },

  async updateUser(email, patch) {
    const normalized = email.toLowerCase();
    if (useMongo) {
      return UserModel.findOneAndUpdate({ email: normalized }, { $set: patch }, { new: true }).lean();
    }
    const db = readJsonDb();
    const idx = db.users.findIndex((u) => u.email.toLowerCase() === normalized);
    if (idx === -1) return null;
    db.users[idx] = { ...db.users[idx], ...patch };
    writeJsonDb(db);
    return db.users[idx];
  },

  async getInventory() {
    if (useMongo) return InventoryModel.find({}).lean();
    return readJsonDb().inventory;
  },

  async updateInventoryStock(itemId, stock, threshold) {
    if (useMongo) {
      const update = { stock: Number(stock) };
      if (threshold !== undefined) update.threshold = Number(threshold);
      return InventoryModel.findOneAndUpdate({ id: itemId }, { $set: update }, { new: true }).lean();
    }
    const db = readJsonDb();
    const idx = db.inventory.findIndex((i) => i.id === itemId);
    if (idx === -1) return null;
    db.inventory[idx].stock = Number(stock);
    if (threshold !== undefined) db.inventory[idx].threshold = Number(threshold);
    writeJsonDb(db);
    return db.inventory[idx];
  },

  async decrementInventory(itemIds) {
    if (useMongo) {
      for (const id of itemIds) {
        await InventoryModel.findOneAndUpdate({ id, stock: { $gt: 0 } }, { $inc: { stock: -1 } });
      }
      return InventoryModel.find({}).lean();
    }
    const db = readJsonDb();
    for (const id of itemIds) {
      const item = db.inventory.find((i) => i.id === id);
      if (item && item.stock > 0) item.stock -= 1;
    }
    writeJsonDb(db);
    return db.inventory;
  },

  async createOrder(orderData) {
    const order = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      ...orderData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (useMongo) {
      await OrderModel.create(order);
      return order;
    }
    const db = readJsonDb();
    db.orders.unshift(order);
    writeJsonDb(db);
    return order;
  },

  async getOrdersByUser(userId) {
    if (useMongo) return OrderModel.find({ userId }).sort({ createdAt: -1 }).lean();
    return readJsonDb().orders.filter((o) => o.userId === userId);
  },

  async getAllOrders() {
    if (useMongo) return OrderModel.find({}).sort({ createdAt: -1 }).lean();
    return readJsonDb().orders;
  },

  async updateOrderStatus(orderId, status) {
    const updatedAt = new Date().toISOString();
    if (useMongo) {
      return OrderModel.findOneAndUpdate(
        { id: orderId },
        { $set: { status, updatedAt } },
        { new: true }
      ).lean();
    }
    const db = readJsonDb();
    const idx = db.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return null;
    db.orders[idx].status = status;
    db.orders[idx].updatedAt = updatedAt;
    writeJsonDb(db);
    return db.orders[idx];
  },
};
