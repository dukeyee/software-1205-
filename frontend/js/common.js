const API_BASE = "";

// 把任何要放進 innerHTML 的文字先轉義，避免 XSS
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

// 管理員 API 需要帶上登入時拿到的 token
function authHeaders(extra = {}) {
  const user = getCurrentUser();
  return user && user.token ? { ...extra, Authorization: `Bearer ${user.token}` } : { ...extra };
}

function isAdmin() {
  const user = getCurrentUser();
  return Boolean(user && user.role === "admin" && user.token);
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("aero_user") || "null");
  } catch {
    return null;
  }
}

function renderUserPanel() {
  const container = document.getElementById("user-panel");
  if (!container) return;

  const user = getCurrentUser();
  if (user) {
    container.innerHTML = `
      <span>登入中：<strong>${escapeHTML(user.display_name)}</strong> (${escapeHTML(user.role)})</span>
      <button type="button" id="btn-logout">登出</button>
    `;
    document.getElementById("btn-logout").addEventListener("click", () => {
      localStorage.removeItem("aero_user");
      window.location.reload();
    });
  } else {
    container.innerHTML = `
      <input type="text" id="login-user" placeholder="帳號" autocomplete="username" />
      <input type="password" id="login-pass" placeholder="密碼" autocomplete="current-password" />
      <button type="button" id="btn-login">登入</button>
    `;
    document.getElementById("btn-login").addEventListener("click", async () => {
      const username = document.getElementById("login-user").value;
      const password = document.getElementById("login-pass").value;
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // [INTENTIONAL BUG] 欄位名稱誤寫為 account，與後端 LoginRequest(username, password) 不符，導致登入無效並在 DevTools 顯示 422 報錯
        body: JSON.stringify({ account: username, password }),
      });
      if (!res.ok) {
        const errData = await res.json();
        console.error("登入失敗 (DevTools 報錯):", res.status, errData);
        throw new Error(`登入 API 錯誤 (${res.status}): ${JSON.stringify(errData.detail)}`);
      }
      const userData = await res.json();
      localStorage.setItem("aero_user", JSON.stringify(userData));
      window.location.reload();
    });
  }
}
