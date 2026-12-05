let productList = [];

// 客戶在這台瀏覽器送出的詢價單（單號 + Email），用來查詢自己的進度
const MY_INQUIRIES_KEY = "aero_my_inquiries";

function getMyInquiries() {
  try {
    return JSON.parse(localStorage.getItem(MY_INQUIRIES_KEY) || "[]");
  } catch {
    return [];
  }
}

function rememberInquiry(id, email) {
  const list = getMyInquiries().filter((x) => x.id !== id);
  list.push({ id, email });
  localStorage.setItem(MY_INQUIRIES_KEY, JSON.stringify(list));
}

async function loadProductOptions() {
  const select = document.getElementById("product-select");
  const res = await fetch(`${API_BASE}/api/products?active_only=true`);
  productList = await res.json();

  select.innerHTML = productList
    .map(
      (p) =>
        `<option value="${escapeHTML(p.id)}">${escapeHTML(p.id)} - ${escapeHTML(p.name)} (NT$ ${Number(p.price).toLocaleString()})</option>`
    )
    .join("");

  const params = new URLSearchParams(window.location.search);
  const preselected = params.get("product");
  if (preselected && productList.some((p) => p.id === preselected)) {
    select.value = preselected;
  }

  updateEstimate();
}

function updateEstimate() {
  const select = document.getElementById("product-select");
  const qtyInput = document.getElementById("quantity");
  const selected = productList.find((p) => p.id === select.value);
  if (!selected) return;

  const unitPrice = selected.price;
  const qty = Number(qtyInput.value || 1);
  const subtotal = unitPrice * qty;

  const shippingFee = 150;
  const total = subtotal + shippingFee;

  document.getElementById("unit-price").textContent = `NT$ ${unitPrice.toLocaleString()}`;
  document.getElementById("estimated-total").textContent = `NT$ ${total.toLocaleString()}`;
  document.getElementById("estimated-total").dataset.rawTotal = total;
}

function renderInquiryRows(rows, emptyText) {
  const tbody = document.getElementById("inquiry-tbody");
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="8">${escapeHTML(emptyText)}</td></tr>`;
    return;
  }
  tbody.innerHTML = rows
    .map(
      (r) => `
      <tr>
        <td>#${escapeHTML(r.id)}</td>
        <td>${escapeHTML(r.customer_name)}<br /><span class="muted">${escapeHTML(r.company)}</span></td>
        <td>${escapeHTML(r.product_name)} (${escapeHTML(r.product_id)})</td>
        <td>${escapeHTML(r.quantity)}</td>
        <td>NT$ ${Number(r.estimated_total).toLocaleString()}</td>
        <td><strong>${escapeHTML(r.status)}</strong></td>
        <td>${r.admin_reply ? escapeHTML(r.admin_reply) : '<span class="muted">尚未回覆</span>'}</td>
        <td>${escapeHTML(r.created_at)}</td>
      </tr>
    `
    )
    .join("");
}

async function loadInquiries() {
  // 管理員看全部；一般訪客只看自己在這台瀏覽器送出的詢價單
  if (isAdmin()) {
    const res = await fetch(`${API_BASE}/api/inquiries`, { headers: authHeaders() });
    if (res.ok) {
      renderInquiryRows(await res.json(), "目前沒有詢價紀錄。");
      return;
    }
  }

  const mine = getMyInquiries();
  const results = await Promise.all(
    mine.map(async ({ id, email }) => {
      const res = await fetch(
        `${API_BASE}/api/inquiries/track/${encodeURIComponent(id)}?email=${encodeURIComponent(email)}`
      );
      return res.ok ? res.json() : null;
    })
  );
  const rows = results.filter(Boolean).sort((a, b) => b.id - a.id);
  renderInquiryRows(rows, "您還沒有送出詢價單。送出後可在這裡追蹤處理進度。");
}

async function handleSubmit(event) {
  event.preventDefault();
  const msg = document.getElementById("form-message");
  msg.textContent = "送出中...";

  const rawTotal = document.getElementById("estimated-total").dataset.rawTotal || "0";

  const payload = {
    customer_name: document.getElementById("customer-name").value.trim(),
    company: document.getElementById("company").value.trim(),
    email: document.getElementById("email").value.trim(),
    product_id: document.getElementById("product-select").value,
    quantity: Number(document.getElementById("quantity").value),
    estimated_total: Number(rawTotal), // 僅供參考，後端會重新計算
    notes: document.getElementById("notes").value.trim(),
  };

  try {
    const res = await fetch(`${API_BASE}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json();
      msg.style.color = "red";
      const detail = typeof err.detail === "string" ? err.detail : "資料格式有誤，請檢查欄位";
      msg.textContent = `送出失敗：${detail}`;
      return;
    }
    const created = await res.json();
    rememberInquiry(created.id, created.email);
    msg.style.color = "green";
    msg.textContent = `詢價單 #${created.id} 已成功送出（總金額 NT$ ${Number(created.estimated_total).toLocaleString()}），我們將盡快與您聯繫！`;
    document.getElementById("inquiry-form").reset();
    document.getElementById("quantity").value = "2";
    updateEstimate();
    loadInquiries();
  } catch (err) {
    msg.style.color = "red";
    msg.textContent = `送出失敗：${err.message}`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();
  loadProductOptions();
  loadInquiries();

  document.getElementById("product-select").addEventListener("change", updateEstimate);
  document.getElementById("quantity").addEventListener("input", updateEstimate);
  document.getElementById("inquiry-form").addEventListener("submit", handleSubmit);
});
