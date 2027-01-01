const USERS_KEY = "oibsip_auth_users_v1";
const SESSION_KEY = "oibsip_auth_session_v1";

function getUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function hashPassword(password) {
  const data = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function showMessage(text, isSuccess = false) {
  const el = document.getElementById("auth-message");
  if (!el) return;
  el.textContent = text;
  el.classList.toggle("success", isSuccess);
}

document.querySelectorAll(".toggle-pw").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = document.getElementById(btn.dataset.target);
    if (!input) return;
    const isPassword = input.type === "password";
    input.type = isPassword ? "text" : "password";
    btn.textContent = isPassword ? "Hide" : "Show";
  });
});

// Simulated Social OAuth (Google / GitHub / LinkedIn)
let activeProvider = null;
const oauthModal = document.getElementById("oauth-modal");
const oauthTitle = document.getElementById("oauth-title");
const oauthSubtitle = document.getElementById("oauth-subtitle");
const oauthEmailInput = document.getElementById("oauth-email");
const oauthForm = document.getElementById("oauth-form");
const oauthCancel = document.getElementById("oauth-cancel");

if (oauthModal) {
  document.querySelectorAll(".oauth-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeProvider = btn.dataset.provider;
      oauthTitle.textContent = `Continue with ${activeProvider}`;
      oauthSubtitle.textContent = `Authorize your ${activeProvider} account to sign in to VaultAuth.`;
      oauthEmailInput.value = "";
      oauthModal.classList.remove("hidden");
      oauthEmailInput.focus();
    });
  });

  oauthCancel.addEventListener("click", () => {
    oauthModal.classList.add("hidden");
    activeProvider = null;
  });

  oauthForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = oauthEmailInput.value.trim();
    if (!email || !activeProvider) return;

    const users = getUsers();
    const existing = users.find(
      (u) => u.username.toLowerCase() === email.toLowerCase()
    );
    if (!existing) {
      users.push({
        username: email,
        passwordHash: null,
        provider: activeProvider,
        createdAt: new Date().toISOString(),
      });
      saveUsers(users);
    }

    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        username: email,
        provider: activeProvider,
        loggedInAt: new Date().toISOString(),
      })
    );
    window.location.href = "dashboard.html";
  });
}

const page = document.body.dataset.page;

if (page === "dashboard") {
  const session = getSession();
  if (!session || !session.username) {
    window.location.replace("index.html");
  } else {
    document.getElementById("current-user").textContent = session.username;
    document.getElementById("meta-user").textContent = session.username;
    document.getElementById("meta-provider").textContent =
      session.provider || "Email & Password (SHA-256)";
    document.getElementById("meta-time").textContent = new Date(
      session.loggedInAt
    ).toLocaleString();
    document.getElementById("logout-btn").addEventListener("click", () => {
      localStorage.removeItem(SESSION_KEY);
      window.location.replace("index.html");
    });
  }
}

if (page === "register") {
  const form = document.getElementById("register-form");
  const pwInput = document.getElementById("reg-password");
  const ruleLen = document.getElementById("rule-len");
  const ruleNum = document.getElementById("rule-num");

  pwInput.addEventListener("input", () => {
    const val = pwInput.value;
    ruleLen.classList.toggle("valid", val.length >= 8);
    ruleNum.classList.toggle("valid", /\d/.test(val));
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = document.getElementById("reg-username").value.trim();
    const password = pwInput.value;

    if (!username || !password) {
      showMessage("Both username/email and password are required.");
      return;
    }

    if (password.length < 8 || !/\d/.test(password)) {
      showMessage("Password must be at least 8 characters and include at least 1 number.");
      return;
    }

    const users = getUsers();
    const duplicate = users.some(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );
    if (duplicate) {
      showMessage("An account with this username/email already exists.");
      return;
    }

    const passwordHash = await hashPassword(password);
    users.push({
      username,
      passwordHash,
      provider: "Email & Password (SHA-256)",
      createdAt: new Date().toISOString(),
    });
    saveUsers(users);

    showMessage("Account created. Redirecting to sign in...", true);
    setTimeout(() => {
      window.location.href = "index.html";
    }, 900);
  });
}

if (page === "login") {
  const existingSession = getSession();
  if (existingSession && existingSession.username) {
    window.location.replace("dashboard.html");
  }

  const form = document.getElementById("login-form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value;

    if (!username || !password) {
      showMessage("Please enter both username/email and password.");
      return;
    }

    const users = getUsers();
    const passwordHash = await hashPassword(password);
    const matched = users.find(
      (u) =>
        u.username.toLowerCase() === username.toLowerCase() &&
        u.passwordHash === passwordHash
    );

    if (!matched) {
      showMessage("Invalid username/email or password.");
      return;
    }

    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        username: matched.username,
        provider: matched.provider || "Email & Password (SHA-256)",
        loggedInAt: new Date().toISOString(),
      })
    );
    window.location.href = "dashboard.html";
  });
}
