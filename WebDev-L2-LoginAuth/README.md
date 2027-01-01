# WebDev-L2-LoginAuth (VaultAuth)

Oasis Infobyte SIP — Web Development & Designing (Level 2, Task 4).

## Overview
Full-stack authentication system built with **Node.js, Express, express-session, bcryptjs**, and **real OAuth 2.0** for **Google**, **GitHub**, and **LinkedIn**.

## Setup & Running
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your OAuth Client IDs and Secrets:
   ```bash
   cp .env.example .env
   ```
   - **Google Redirect URI:** `http://localhost:3000/auth/google/callback`
   - **GitHub Callback URL:** `http://localhost:3000/auth/github/callback`
   - **LinkedIn Redirect URL:** `http://localhost:3000/auth/linkedin/callback`
3. Start the server:
   ```bash
   npm start
   ```
4. Open `http://localhost:3000` in your browser.
