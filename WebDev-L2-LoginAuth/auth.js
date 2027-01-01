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

const page = document.body.dataset.page;

if (page === "dashboard") {
  const session = getSession();
  if (!session || !session.username) {
    window.location.replace("index.html");
  } else {
    document.getElementById("current-user").textContent = session.username;
    document.getElementById("logout-btn").addEventListener("click", () => {
      localStorage.removeItem(SESSION_KEY);
      window.location.replace("index.html");
    });
  }
}

if (page === "register") {
  const form = document.getElementById("register-form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = document.getElementById("reg-username").value.trim();
    const password = document.getElementById("reg-password").value;

    if (!username || !password) {
      showMessage("Both username/email and password are required.");
      return;
    }

    if (password.length < 8 || !/\d/.test(password)) {
      showMessage("Password must be at least 8 characters long and include at least 1 number.");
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
    users.push({ username, passwordHash, createdAt: new Date().toISOString() });
    saveUsers(users);

    showMessage("Registration successful! Redirecting to login...", true);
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
      JSON.stringify({ username: matched.username, loggedInAt: new Date().toISOString() })
    );
    window.location.href = "dashboard.html";
  });
}
