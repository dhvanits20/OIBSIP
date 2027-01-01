# WebDev-L3-PizzaDelivery — PizzaCraft Full-Stack Application

Oasis Infobyte SIP — Web Development & Designing (Level 3, Task 1).

## Overview
Full-stack pizza ordering and inventory management platform with separate **Customer** and **Admin** roles, 4-step custom pizza builder, Razorpay test checkout, real-time order tracking, and `node-cron` low-stock email alerts.

## Tech Stack
- **Frontend:** React.js (Vite)
- **Backend:** Node.js + Express.js, JWT, bcryptjs, Nodemailer, `node-cron`
- **Database:** MongoDB (Mongoose) with automatic local JSON fallback if MongoDB is not running locally
- **Payments:** Razorpay (Test Mode)

## Running Locally
1. **Backend:**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   npm start
   ```
2. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173`. Default Admin credentials: `admin@pizzacraft.local` / `Admin@123`.
