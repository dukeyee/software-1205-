// 介面動畫：只處理視覺效果，不改動任何資料邏輯
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. 頁面淡入由 CSS 處理（body 的 page-in 動畫），JS 失效時頁面仍正常顯示

  document.addEventListener("DOMContentLoaded", () => {
    // 2. 清單 / 表格 / 卡片重新渲染時，依序播放進場動畫
    const animateChildren = (el) => {
      [...el.children].forEach((child, i) => {
        child.classList.remove("enter");
        void child.offsetWidth; // 重新觸發動畫
        child.style.setProperty("--i", i);
        child.classList.add("enter");
      });
    };

    const watchList = (selector, { skeleton = false } = {}) => {
      const el = document.querySelector(selector);
      if (!el) return;
      const update = () => {
        const hasElements = el.children.length > 0;
        if (skeleton) el.classList.toggle("is-loading", !hasElements && /載入中/.test(el.textContent));
        if (hasElements) animateChildren(el);
      };
      update();
      new MutationObserver(update).observe(el, { childList: true });
    };

    watchList("#product-grid", { skeleton: true });
    watchList("#draft-list");
    watchList("#inquiry-tbody");
    watchList("#admin-products-tbody");
    watchList("#admin-inquiries-tbody");

    // 3. 預估總金額變動時跳動一下
    const total = document.getElementById("estimated-total");
    if (total) {
      let last = total.textContent;
      new MutationObserver(() => {
        if (total.textContent === last) return;
        last = total.textContent;
        total.classList.remove("bump");
        void total.offsetWidth;
        total.classList.add("bump");
      }).observe(total, { childList: true, characterData: true, subtree: true });
    }

    // 4. 表單訊息出現時滑入
    const msg = document.getElementById("form-message");
    if (msg) {
      new MutationObserver(() => {
        msg.classList.remove("flash");
        void msg.offsetWidth;
        msg.classList.add("flash");
      }).observe(msg, { childList: true, characterData: true, subtree: true });
    }

    // 5. 回到頂端按鈕
    const toTop = document.createElement("button");
    toTop.type = "button";
    toTop.className = "to-top";
    toTop.setAttribute("aria-label", "回到頂端");
    toTop.textContent = "↑";
    toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    document.body.appendChild(toTop);
    const onScroll = () => toTop.classList.toggle("show", window.scrollY > 320);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  });

  // 6. 按鈕點擊漣漪
  if (!reduceMotion) {
    document.addEventListener("pointerdown", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const r = document.createElement("span");
      r.className = "ripple";
      r.style.width = r.style.height = `${size}px`;
      r.style.left = `${e.clientX - rect.left - size / 2}px`;
      r.style.top = `${e.clientY - rect.top - size / 2}px`;
      btn.appendChild(r);
      r.addEventListener("animationend", () => r.remove());
    });
  }

  // 7. 換頁時先淡出再跳轉（同站連結）
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link || reduceMotion || e.ctrlKey || e.metaKey || e.shiftKey || link.target) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname) return;
    e.preventDefault();
    document.body.classList.add("is-leaving");
    setTimeout(() => (location.href = url.href), 220);
  });

  // 從上一頁返回時（bfcache）確保畫面是顯示狀態
  window.addEventListener("pageshow", () => document.body.classList.remove("is-leaving"));
})();
