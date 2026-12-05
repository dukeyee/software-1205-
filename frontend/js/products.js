let draftItems = [];
let currentProducts = [];

async function loadProducts() {
  const category = document.getElementById("category-select").value;
  const keyword = document.getElementById("keyword-input").value.trim();

  const params = new URLSearchParams();
  params.set("active_only", "true");
  if (category && category !== "全部") {
    params.set("category", category);
  }
  if (keyword) {
    params.set("keyword", keyword);
  }

  const grid = document.getElementById("product-grid");
  grid.textContent = "載入中...";

  try {
    const res = await fetch(`${API_BASE}/api/products?${params.toString()}`);
    const products = await res.json();
    currentProducts = products;

    if (!products.length) {
      grid.innerHTML = "<p>找不到符合條件的產品。</p>";
      return;
    }

    grid.innerHTML = products
      .map(
        (p) => `
        <div class="product-card">
          <img src="${escapeHTML(p.image_url)}" alt="${escapeHTML(p.name)}" />
          <h3>${escapeHTML(p.name)}</h3>
          <div class="muted">編號：${escapeHTML(p.id)} ｜ 分類：${escapeHTML(p.category)}</div>
          <p>${escapeHTML(p.specs)}</p>
          <div class="price-text">NT$ ${Number(p.price).toLocaleString()}</div>
          <div style="margin-top:8px; display:flex; gap:6px;">
            <button type="button" data-add-draft="${escapeHTML(p.id)}">加入暫存清單</button>
            <a class="btn-link" href="/inquiry.html?product=${encodeURIComponent(p.id)}">立即詢價</a>
          </div>
        </div>
      `
      )
      .join("");
  } catch (err) {
    grid.innerHTML = `<p style="color:red;">載入產品失敗：${escapeHTML(err.message)}</p>`;
  }
}

function addToDraft(id) {
  const product = currentProducts.find((p) => p.id === id);
  if (!product) return;
  draftItems.push({ id: product.id, name: product.name, price: product.price });
  renderDraftList();
}

function renderDraftList() {
  const ul = document.getElementById("draft-list");
  if (!draftItems.length) {
    ul.innerHTML = '<li class="muted">尚未加入任何產品</li>';
    return;
  }
  ul.innerHTML = draftItems
    .map(
      (item, idx) =>
        `<li>#${idx + 1} [${escapeHTML(item.id)}] ${escapeHTML(item.name)} - NT$ ${Number(item.price).toLocaleString()}</li>`
    )
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();
  loadProducts();

  document.getElementById("btn-search").addEventListener("click", loadProducts);
  document.getElementById("category-select").addEventListener("change", loadProducts);
  document.getElementById("keyword-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") loadProducts();
  });
  document.getElementById("product-grid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add-draft]");
    if (btn) addToDraft(btn.dataset.addDraft);
  });
});
