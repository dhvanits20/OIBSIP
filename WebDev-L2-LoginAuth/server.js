require("dotenv").config();

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const express = require("express");
const session = require("express-session");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const BASE_URL = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, "");
const USERS_FILE = path.join(__dirname, "users.json");

app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24,
    },
  })
);

function readUsers() {
  try {
    if (!fs.existsSync(USERS_FILE)) return [];
    return JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
}

function upsertOAuthUser({ provider, providerId, email, name, avatar }) {
  const users = readUsers();
  let user = users.find(
    (u) =>
      (u.provider === provider && u.providerId === providerId) ||
      (email && u.email && u.email.toLowerCase() === email.toLowerCase())
  );

  if (!user) {
    user = {
      id: crypto.randomUUID(),
      username: email || `${provider.toLowerCase()}_${providerId}`,
      email: email || "",
      name: name || email || provider,
      avatar: avatar || "",
      provider,
      providerId,
      passwordHash: null,
      createdAt: new Date().toISOString(),
    };
    users.push(user);
  } else {
    user.provider = provider;
    user.providerId = providerId;
    if (name) user.name = name;
    if (avatar) user.avatar = avatar;
  }

  writeUsers(users);
  return user;
}

function setSessionUser(req, user) {
  req.session.user = {
    id: user.id,
    username: user.username,
    email: user.email,
    name: user.name || user.username,
    avatar: user.avatar || "",
    provider: user.provider,
    loggedInAt: new Date().toISOString(),
  };
}

// Protect dashboard.html directly on the server
app.get("/dashboard.html", (req, res, next) => {
  if (!req.session.user) {
    return res.redirect("/index.html");
  }
  next();
});

app.use(express.static(path.join(__dirname, "public")));

// Email/Password Registration
app.post("/api/register", async (req, res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");

  if (!username || !password) {
    return res.status(400).json({ error: "Both username/email and password are required." });
  }
  if (password.length < 8 || !/\d/.test(password)) {
    return res
      .status(400)
      .json({ error: "Password must be at least 8 characters and include at least 1 number." });
  }

  const users = readUsers();
  const exists = users.some((u) => u.username.toLowerCase() === username.toLowerCase());
  if (exists) {
    return res.status(409).json({ error: "An account with this username/email already exists." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  users.push({
    id: crypto.randomUUID(),
    username,
    email: username.includes("@") ? username : "",
    name: username,
    provider: "Email & Password (bcrypt)",
    passwordHash,
    createdAt: new Date().toISOString(),
  });
  writeUsers(users);

  return res.status(201).json({ message: "Account created successfully." });
});

// Email/Password Login
app.post("/api/login", async (req, res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");

  if (!username || !password) {
    return res.status(400).json({ error: "Please enter both username/email and password." });
  }

  const users = readUsers();
  const user = users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: "Invalid username/email or password." });
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    return res.status(401).json({ error: "Invalid username/email or password." });
  }

  setSessionUser(req, user);
  return res.json({ user: req.session.user });
});

app.get("/api/me", (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  return res.json({ user: req.session.user });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ ok: true });
  });
});

// --- Google OAuth 2.0 ---
app.get("/auth/google", (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.redirect("/index.html?error=missing_config&provider=Google");
  }
  const state = crypto.randomBytes(16).toString("hex");
  req.session.oauthState = state;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${BASE_URL}/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

app.get("/auth/google/callback", async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code || state !== req.session.oauthState) {
      return res.redirect("/index.html?error=oauth_failed&provider=Google");
    }

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: String(code),
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${BASE_URL}/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return res.redirect("/index.html?error=oauth_failed&provider=Google");
    }

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileRes.json();

    const user = upsertOAuthUser({
      provider: "Google",
      providerId: String(profile.id),
      email: profile.email,
      name: profile.name,
      avatar: profile.picture,
    });
    setSessionUser(req, user);
    return res.redirect("/dashboard.html");
  } catch {
    return res.redirect("/index.html?error=oauth_failed&provider=Google");
  }
});

// --- GitHub OAuth 2.0 ---
app.get("/auth/github", (req, res) => {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId || !process.env.GITHUB_CLIENT_SECRET) {
    return res.redirect("/index.html?error=missing_config&provider=GitHub");
  }
  const state = crypto.randomBytes(16).toString("hex");
  req.session.oauthState = state;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${BASE_URL}/auth/github/callback`,
    scope: "read:user user:email",
    state,
  });
  res.redirect(`https://github.com/login/oauth/authorize?${params}`);
});

app.get("/auth/github/callback", async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code || state !== req.session.oauthState) {
      return res.redirect("/index.html?error=oauth_failed&provider=GitHub");
    }

    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code: String(code),
        redirect_uri: `${BASE_URL}/auth/github/callback`,
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return res.redirect("/index.html?error=oauth_failed&provider=GitHub");
    }

    const ghHeaders = {
      Authorization: `Bearer ${tokenData.access_token}`,
      "User-Agent": "VaultAuth-OAuth",
    };
    const [profileRes, emailsRes] = await Promise.all([
      fetch("https://api.github.com/user", { headers: ghHeaders }),
      fetch("https://api.github.com/user/emails", { headers: ghHeaders }),
    ]);
    const profile = await profileRes.json();
    const emails = await emailsRes.json();
    const primaryEmail = Array.isArray(emails)
      ? (emails.find((e) => e.primary) || emails[0])?.email
      : profile.email;

    const user = upsertOAuthUser({
      provider: "GitHub",
      providerId: String(profile.id),
      email: primaryEmail || `${profile.login}@users.noreply.github.com`,
      name: profile.name || profile.login,
      avatar: profile.avatar_url,
    });
    setSessionUser(req, user);
    return res.redirect("/dashboard.html");
  } catch {
    return res.redirect("/index.html?error=oauth_failed&provider=GitHub");
  }
});

// --- LinkedIn OpenID Connect / OAuth 2.0 ---
app.get("/auth/linkedin", (req, res) => {
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  if (!clientId || !process.env.LINKEDIN_CLIENT_SECRET) {
    return res.redirect("/index.html?error=missing_config&provider=LinkedIn");
  }
  const state = crypto.randomBytes(16).toString("hex");
  req.session.oauthState = state;
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: `${BASE_URL}/auth/linkedin/callback`,
    scope: "openid profile email",
    state,
  });
  res.redirect(`https://www.linkedin.com/oauth/v2/authorization?${params}`);
});

app.get("/auth/linkedin/callback", async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code || state !== req.session.oauthState) {
      return res.redirect("/index.html?error=oauth_failed&provider=LinkedIn");
    }

    const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: String(code),
        client_id: process.env.LINKEDIN_CLIENT_ID,
        client_secret: process.env.LINKEDIN_CLIENT_SECRET,
        redirect_uri: `${BASE_URL}/auth/linkedin/callback`,
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return res.redirect("/index.html?error=oauth_failed&provider=LinkedIn");
    }

    const profileRes = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileRes.json();

    const user = upsertOAuthUser({
      provider: "LinkedIn",
      providerId: String(profile.sub),
      email: profile.email,
      name: profile.name,
      avatar: profile.picture,
    });
    setSessionUser(req, user);
    return res.redirect("/dashboard.html");
  } catch {
    return res.redirect("/index.html?error=oauth_failed&provider=LinkedIn");
  }
});

app.listen(PORT, () => {
  console.log(`VaultAuth server running at ${BASE_URL}`);
});
