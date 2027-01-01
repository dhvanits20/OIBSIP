<div align="center">

# VaultAuth — Client-Side Authentication System

**Oasis Infobyte SIP · Web Development & Designing (Level 2 · Task 4)**

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)]()
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)]()
[![Web Crypto](https://img.shields.io/badge/Security-SHA--256%20Hashing-059669?style=flat-square)]()

</div>

---

## Overview

A zero-setup authentication flow featuring split-screen **Registration**, **Login**, **SHA-256 password hashing**, and a **Protected Dashboard** route.

## Security & Flow

| Page | Purpose |
| :--- | :--- |
| [`register.html`](./register.html) | Enforces 8+ char & 1+ number password rules, checks duplicates, hashes with SHA-256 |
| [`index.html`](./index.html) | Validates credentials without revealing which field failed; show/hide password toggle |
| [`dashboard.html`](./dashboard.html) | Protected route redirecting unauthenticated visitors to `index.html`; includes Sign Out |

<details>
<summary><strong>How to Run</strong></summary>

Open [`index.html`](./index.html) directly in your browser—no backend or `.env` configuration required.

</details>
