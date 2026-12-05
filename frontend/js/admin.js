const INQUIRY_STATUSES = ["待處理", "報價中", "已回覆", "已結案"];

function showLoginRequired() {
  const msg = "請先以管理員帳號登入，才能使用後台功能。";
  document.getElementById("admin-products-tbody").innerHTML = `<tr><td colspan="6" class="muted">${msg}</td></tr>`;
  document.getElementById("admin-inquiries-tbody").innerHTML = `<tr><td colspan="7" class="muted">${msg}</td></tr>`;
}

// 管理員 API 回 401/403 時（未登入或登入過期），清掉登入狀態並提示
function handleAuthError(res) {
  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem("aero_user");
    renderUserPanel();
    showLoginRequired();
    return true;
  }
  return false;
}

async function loadAdminProducts() {
  const tbody = document.getElementById("admin-products-tbody");
  const res = await fetch(`${API_BASE}/api/products`);
  const products = await res.json();

  tbody.innerHTML = products
    .map(
      (p) => `
      <tr>
        <td>${escapeHTML(p.id)}</td>
        <td>${escapeHTML(p.name)}</td>
        <td>${escapeHTML(p.category)}</td>
        <td>${p.is_active ? '<span class="badge-on">上架中</span>' : '<span class="badge-off">已下架</span>'}</td>
        <td>
          <input type="number" data-price-for="${escapeHTML(p.id)}" value="${Number(p.price)}" min="0" style="width:100px;" />
        </td>
        <td>
          <button type="button" data-action="save-price" data-id="${escapeHTML(p.id)}">更新定價</button>
          <button type="button" data-action="toggle-active" data-id="${escapeHTML(p.id)}" data-next="${!p.is_active}">
            ${p.is_active ? "設為下架" : "重新上架"}
          </button>
        </td>
      </tr>
    `
    )
    .join("");
}

async function savePrice(productId) {
  const input = [...document.querySelectorAll("[data-price-for]")].find((el) => el.dataset.priceFor === productId);
  const price = Number(input.value);
  const res = await fetch(`${API_BASE}/api/products/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ price }),
  });
  if (handleAuthError(res)) return;
  if (res.ok) {
    alert(`已更新 ${productId} 定價為 NT$ ${price}`);
    loadAdminProducts();
  } else {
    alert("更新定價失敗");
  }
}

async function toggleActive(productId, nextActive) {
  const res = await fetch(`${API_BASE}/api/products/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ is_active: nextActive }),
  });
  if (handleAuthError(res)) return;
  if (res.ok) {
    alert(`已將 ${productId} 狀態改為：${nextActive ? "上架中" : "已下架"}`);
    loadAdminProducts();
  } else {
    alert("切換上下架失敗");
  }
}

async function loadAdminInquiries() {
  const tbody = document.getElementById("admin-inquiries-tbody");
  const res = await fetch(`${API_BASE}/api/inquiries`, { headers: authHeaders() });
  if (handleAuthError(res)) return;
  const rows = await res.json();

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="7">目前沒有詢價單。</td></tr>';
    return;
  }

  tbody.innerHTML = rows
    .map(
      (r) => `
      <tr>
        <td>#${escapeHTML(r.id)}</td>
        <td>${escapeHTML(r.customer_name)}<br /><span class="muted">${escapeHTML(r.company)}</span><br /><span class="muted">${escapeHTML(r.email)}</span></td>
        <td>${escapeHTML(r.product_name)}<br />數量：${escapeHTML(r.quantity)}</td>
        <td>NT$ ${Number(r.estimated_total).toLocaleString()}</td>
        <td>
          <select data-status-for="${Number(r.id)}">
            ${INQUIRY_STATUSES.map(
              (s) => `<option value="${s}" ${r.status === s ? "selected" : ""}>${s}</option>`
            ).join("")}
          </select>
        </td>
        <td>
          <textarea data-reply-for="${Number(r.id)}" rows="2" style="width:220px;">${escapeHTML(r.admin_reply || "")}</textarea>
        </td>
        <td>
          <button type="button" data-action="save-reply" data-id="${Number(r.id)}">儲存回覆</button>
        </td>
      </tr>
    `
    )
    .join("");
}

async function saveInquiryReply(inquiryId) {
  const status = document.querySelector(`[data-status-for="${inquiryId}"]`).value;
  const admin_reply = document.querySelector(`[data-reply-for="${inquiryId}"]`).value.trim();

  const res = await fetch(`${API_BASE}/api/inquiries/${inquiryId}`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ status, admin_reply }),
  });
  if (handleAuthError(res)) return;
  if (res.ok) {
    alert(`已更新詢價單 #${inquiryId}`);
    loadAdminInquiries();
  } else {
    alert("更新詢價單失敗");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();

  if (!isAdmin()) {
    showLoginRequired();
    return;
  }

  loadAdminProducts();
  loadAdminInquiries();

  document.querySelector("main").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "save-price") savePrice(id);
    if (action === "toggle-active") toggleActive(id, btn.dataset.next === "true");
    if (action === "save-reply") saveInquiryReply(Number(id));
  });
});
