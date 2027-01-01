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

// Display OAuth redirect errors if any
const params = new URLSearchParams(window.location.search);
if (params.get("error") === "missing_config") {
  const provider = params.get("provider") || "OAuth";
  showMessage(
    `${provider} OAuth is not configured yet. Add ${provider.toUpperCase()}_CLIENT_ID and ${provider.toUpperCase()}_CLIENT_SECRET to .env.`
  );
} else if (params.get("error") === "oauth_failed") {
  const provider = params.get("provider") || "OAuth";
  showMessage(`${provider} authentication failed or was cancelled.`);
}

const page = document.body.dataset.page;

if (page === "dashboard") {
  fetch("/api/me")
    .then((res) => {
      if (!res.ok) throw new Error("Unauthorized");
      return res.json();
    })
    .then(({ user }) => {
      document.getElementById("current-user").textContent = user.name || user.username;
      document.getElementById("meta-user").textContent = user.email || user.username;
      document.getElementById("meta-provider").textContent = user.provider || "Email";
      document.getElementById("meta-time").textContent = new Date(
        user.loggedInAt
      ).toLocaleString();
    })
    .catch(() => {
      window.location.replace("/index.html");
    });

  document.getElementById("logout-btn").addEventListener("click", async () => {
    await fetch("/api/logout", { method: "POST" });
    window.location.replace("/index.html");
  });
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

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      showMessage(data.error || "Registration failed.");
      return;
    }

    showMessage("Account created. Redirecting to sign in...", true);
    setTimeout(() => {
      window.location.href = "/index.html";
    }, 850);
  });
}

if (page === "login") {
  fetch("/api/me").then((res) => {
    if (res.ok) window.location.replace("/dashboard.html");
  });

  const form = document.getElementById("login-form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value;

    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      showMessage(data.error || "Invalid username/email or password.");
      return;
    }

    window.location.href = "/dashboard.html";
  });
}
