# WebDev-L2-LoginAuth

Oasis Infobyte SIP — Web Development & Designing (Level 2, Task 4).

## Overview
A client-side authentication system with registration, login validation, SHA-256 password hashing, and a protected dashboard page.

## Implemented Features
- **Registration (`register.html`):** enforces non-empty fields, minimum 8-character password with at least 1 number, and duplicate username/email checks
- **Login (`index.html`):** validates credentials without revealing which field is incorrect
- **Password Security:** hashes passwords using the browser's `crypto.subtle` SHA-256 API before storing in `localStorage`
- **Protected Dashboard (`dashboard.html`):** redirects unauthenticated visitors to `index.html`; includes a Sign Out button that clears the session
