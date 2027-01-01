<div align="center">

# PizzaCraft — Full-Stack Pizza Delivery & Kitchen Inventory Platform

**Oasis Infobyte SIP · Web Development & Designing (Level 3 · Task 1)**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)]()
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=node.js&logoColor=white)]()
[![MongoDB](https://img.shields.io/badge/Database-MongoDB%20%2B%20JSON%20Fallback-47A248?style=flat-square&logo=mongodb&logoColor=white)]()
[![Razorpay](https://img.shields.io/badge/Payments-Razorpay%20Test%20Mode-02042B?style=flat-square)]()

</div>

---

## Overview

A production-style full-stack pizza ordering and kitchen inventory platform featuring a **Feane-inspired public storefront**, **auth-gated ordering**, a **4-step Custom Pizza Builder**, **Razorpay Test Mode checkout**, **real-time order tracking**, and a separate **Admin Inventory & Order Management Portal** with `node-cron` low-stock email alerts.

## Architecture & Features

### Customer Side
- **Public Storefront:** Hero banner, special offers, filterable signature pizza menu, and 4-step Custom Pizza Builder (5 bases, 5 sauces, 4 cheeses, multi-select vegetables).
- **Auth-Gated Ordering:** Visitors must sign in or register (with email verification token & forgot/reset password flow) before completing checkout.
- **Razorpay Test Mode:** Simulates payment confirmation and displays an **Order Completed!** modal with Payment ID and Order ID.
- **Live Order Tracker:** Separates **Active Orders** (`Order Received` → `In Kitchen`) and **Past Orders** (`Sent to Delivery`) with 3-second real-time polling.

### Admin Side
- **Separate Admin Portal:** Accessible via the top-right account icon (`admin@pizzacraft.local` / `Admin@123`).
- **Inventory Management:** Tracks stock across bases, sauces, cheeses, and vegetables; automatically decrements stock on every order and supports manual restocking.
- **Automated Alerts:** `node-cron` scheduled job monitors stock thresholds (`< 20` units) and dispatches Nodemailer alerts.

---

<details>
<summary><strong>Quick Launch (Windows & Manual Setup)</strong></summary>

### Option 1: One-Click Launcher (Windows)
Double-click [`start.bat`](./start.bat) to install dependencies, start both backend (`:5000`) and frontend (`:5173`), and open the app in your browser.

### Option 2: Manual Setup
```bash
# 1. Backend
cd backend
npm install
cp .env.example .env
node server.js

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

</details>
