// Ridoy's Collection — Bilingual Storefront, Cart & WhatsApp Ordering App

(function () {
  const I18N = window.RC_I18N;
  const CONFIG = window.RC_CONFIG;
  const PRODUCTS = window.RC_PRODUCTS;

  const state = {
    lang: localStorage.getItem("rc_lang") === "en" ? "en" : "bn",
    category: "all",
    search: "",
    sort: "featured",
    cart: loadCart(),
    area: "dhaka",
    payment: "COD",
    qvProductId: null,
    qvVariantId: null,
    qvQty: 1
  };

  function loadCart() {
    try {
      const raw = localStorage.getItem("rc_cart");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    localStorage.setItem("rc_cart", JSON.stringify(state.cart));
  }

  function t(path) {
    const parts = path.split(".");
    let node = I18N[state.lang];
    for (const part of parts) {
      if (node == null) return path;
      node = node[part];
    }
    return node;
  }

  function formatBDT(amount) {
    const formatted = Number(amount).toLocaleString("en-US");
    return `৳${formatted}`;
  }

  function showToast(msg) {
    const container = document.getElementById("toastContainer");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  function getWaUrl(message) {
    return `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
  }

  function getProductById(id) {
    return PRODUCTS.find((p) => p.id === id);
  }

  function getCartKey(productId, variantId) {
    return `${productId}__${variantId || "default"}`;
  }

  function getUnitPrice(product, variantId) {
    if (variantId && product.variants && product.variants.length) {
      const v = product.variants.find((item) => item.id === variantId);
      if (v) return v.price;
    }
    return product.price;
  }

  function getVariantLabel(product, variantId) {
    if (!variantId || !product.variants || !product.variants.length) return "";
    const v = product.variants.find((item) => item.id === variantId);
    return v ? v.label[state.lang] : "";
  }

  // Translation Pass
  function applyStaticTranslations() {
    document.documentElement.lang = state.lang;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const val = t(el.getAttribute("data-i18n"));
      if (typeof val === "string") el.textContent = val;
    });

    document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
      const val = t(el.getAttribute("data-i18n-ph"));
      if (typeof val === "string") el.placeholder = val;
    });

    document.querySelectorAll("#langToggle .lang-opt").forEach((opt) => {
      opt.classList.toggle("active", opt.dataset.lang === state.lang);
    });
  }

  // Render Category Chips
  function renderCategories() {
    const container = document.getElementById("categoryChips");
    const keys = ["all", "combo", "trees", "wall", "rack", "led"];
    container.innerHTML = keys
      .map((key) => {
        const active = state.category === key ? "active" : "";
        return `<button type="button" role="tab" aria-selected="${state.category === key}" class="chip ${active}" data-category="${key}">${t(`shop.categories.${key}`)}</button>`;
      })
      .join("");

    container.querySelectorAll(".chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.category;
        renderCategories();
        renderCatalog();
      });
    });
  }

  // Product Card HTML
  function buildProductCard(product) {
    const isQuote = product.price === null;
    const title = product.name[state.lang];
    const desc = product.short[state.lang];
    const badges = [];

    if (product.badgeType === "flash") {
      badges.push(`<span class="pill-badge pill-flash">${t("shop.flashBadge")}</span>`);
    } else if (product.badgeType === "bestseller") {
      badges.push(`<span class="pill-badge pill-best">${state.lang === "bn" ? "বেস্টসেলার" : "Bestseller"}</span>`);
    }
    if (product.freeDelivery) {
      badges.push(`<span class="pill-badge pill-free">${t("shop.freeDelivery")}</span>`);
    }

    const swatches = product.variants.length
      ? `<div class="card-swatches" aria-label="Available options">
          ${product.variants.map((v) => `<span class="swatch-dot" title="${v.label[state.lang]}" style="background:${v.color}"></span>`).join("")}
        </div>`
      : "";

    const priceHtml = isQuote
      ? `<span class="price-quote">${t("shop.askPrice")}</span>`
      : `<span class="price-main">${formatBDT(product.price)}</span>`;

    const waMessage = isQuote
      ? state.lang === "bn"
        ? `আসসালামু আলাইকুম, আমি "${title}" এর দাম ও বিস্তারিত জানতে চাই।`
        : `Assalamu Alaikum, I would like to ask the price and availability of "${title}".`
      : state.lang === "bn"
        ? `আসসালামু আলাইকুম, আমি "${title}" (${formatBDT(product.price)}) অর্ডার করতে চাই।`
        : `Assalamu Alaikum, I would like to order "${title}" (${formatBDT(product.price)}).`;

    const actionsHtml = isQuote
      ? `<div class="card-actions single-col">
          <a class="btn btn-wa btn-sm" href="${getWaUrl(waMessage)}" target="_blank" rel="noopener noreferrer">${t("shop.askWa")}</a>
        </div>`
      : `<div class="card-actions">
          <button type="button" class="btn btn-primary btn-sm" data-add="${product.id}">${t("shop.addToCart")}</button>
          <a class="btn btn-wa btn-sm" href="${getWaUrl(waMessage)}" target="_blank" rel="noopener noreferrer" aria-label="${t("shop.orderWa")} ${title}">${t("shop.orderWa")}</a>
        </div>`;

    return `
      <article class="product-card">
        <div class="card-media" data-qv="${product.id}">
          <img src="${product.image}" alt="${title}" loading="lazy" width="420" height="420" />
          <div class="card-badges">${badges.join("")}</div>
        </div>
        <div class="card-body">
          <h3 class="card-title" data-qv="${product.id}">${title}</h3>
          <p class="card-desc">${desc}</p>
          ${swatches}
          <div class="card-price-row">${priceHtml}</div>
          ${actionsHtml}
        </div>
      </article>
    `;
  }

  function bindCardEvents(root) {
    root.querySelectorAll("[data-qv]").forEach((el) => {
      el.addEventListener("click", () => openQuickView(el.dataset.qv));
    });
    root.querySelectorAll("[data-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const product = getProductById(btn.dataset.add);
        if (!product) return;
        const defaultVariant = product.variants.length ? product.variants[0].id : null;
        addToCart(product.id, defaultVariant, 1);
      });
    });
  }

  function renderSpotlight() {
    const grid = document.getElementById("spotlightGrid");
    const featured = PRODUCTS.filter((p) => p.featured);
    grid.innerHTML = featured.map(buildProductCard).join("");
    bindCardEvents(grid);
  }

  function renderCatalog() {
    const grid = document.getElementById("productGrid");
    const empty = document.getElementById("emptyState");
    const q = state.search.trim().toLowerCase();

    let list = PRODUCTS.filter((p) => {
      const catMatch = state.category === "all" || p.category === state.category;
      const text = `${p.name.bn} ${p.name.en} ${p.short.bn} ${p.short.en}`.toLowerCase();
      const searchMatch = !q || text.includes(q);
      return catMatch && searchMatch;
    });

    if (state.sort === "low") {
      list = [...list].sort((a, b) => (a.price ?? 999999) - (b.price ?? 999999));
    } else if (state.sort === "high") {
      list = [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    }

    if (!list.length) {
      grid.innerHTML = "";
      empty.hidden = false;
      return;
    }

    empty.hidden = true;
    grid.innerHTML = list.map(buildProductCard).join("");
    bindCardEvents(grid);
  }

  // FAQ Accordion
  function renderFaq() {
    const list = document.getElementById("faqList");
    const items = t("faq.items");
    list.innerHTML = items
      .map(
        (item, idx) => `
      <div class="faq-item">
        <button type="button" class="faq-trigger" aria-expanded="${idx === 0 ? "true" : "false"}" aria-controls="faqPanel${idx}">
          <span>${item.q}</span>
          <svg class="icon icon-xs faq-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>
        <div class="faq-panel" id="faqPanel${idx}" ${idx === 0 ? "" : "hidden"}>${item.a}</div>
      </div>`
      )
      .join("");

    list.querySelectorAll(".faq-trigger").forEach((btn) => {
      btn.addEventListener("click", () => {
        const expanded = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!expanded));
        const panel = document.getElementById(btn.getAttribute("aria-controls"));
        panel.hidden = expanded;
      });
    });
  }

  // Quick View Modal
  function openQuickView(productId) {
    const product = getProductById(productId);
    if (!product) return;

    state.qvProductId = productId;
    state.qvVariantId = product.variants.length ? product.variants[0].id : null;
    state.qvQty = 1;

    renderQuickView();
    const backdrop = document.getElementById("quickViewBackdrop");
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("qvCloseBtn").focus();
  }

  function closeQuickView() {
    document.getElementById("quickViewBackdrop").hidden = true;
    document.body.style.overflow = "";
    state.qvProductId = null;
  }

  function renderQuickView() {
    const product = getProductById(state.qvProductId);
    if (!product) return;

    const isQuote = product.price === null;
    const unitPrice = getUnitPrice(product, state.qvVariantId);
    const title = product.name[state.lang];
    const vLabel = getVariantLabel(product, state.qvVariantId);

    const includesList = product.includes[state.lang].map((line) => `<li>${line}</li>`).join("");

    const variantsHtml = product.variants.length
      ? `<div>
          <label class="sort-label">${t("modal.variantLabel")}</label>
          <div class="variant-group" style="margin-top:6px">
            ${product.variants
              .map(
                (v) => `
              <button type="button" class="variant-pill ${v.id === state.qvVariantId ? "active" : ""}" data-variant="${v.id}">
                <span class="swatch-dot" style="background:${v.color}"></span>
                <span>${v.label[state.lang]}</span>
              </button>`
              )
              .join("")}
          </div>
        </div>`
      : "";

    const waText = isQuote
      ? state.lang === "bn"
        ? `আসসালামু আলাইকুম, আমি "${title}" এর দাম জানতে চাই।`
        : `Assalamu Alaikum, I'd like to ask the price of "${title}".`
      : state.lang === "bn"
        ? `আসসালামু আলাইকুম, আমি অর্ডার করতে চাই:\n• ${title}${vLabel ? ` (${vLabel})` : ""}\n• পরিমাণ: ${state.qvQty}\n• মূল্য: ${formatBDT(unitPrice * state.qvQty)}`
        : `Assalamu Alaikum, I would like to order:\n• ${title}${vLabel ? ` (${vLabel})` : ""}\n• Qty: ${state.qvQty}\n• Total: ${formatBDT(unitPrice * state.qvQty)}`;

    const content = document.getElementById("qvContent");
    content.innerHTML = `
      <div class="qv-image-wrap">
        <img src="${product.image}" alt="${title}" width="420" height="420" />
      </div>
      <div class="qv-info">
        <h3 class="qv-title" id="qvTitle">${title}</h3>
        <div class="qv-price">${isQuote ? t("shop.askPrice") : formatBDT(unitPrice)}</div>
        <p class="card-desc" style="-webkit-line-clamp:unset">${product.short[state.lang]}</p>
        <div class="qv-delivery-note">${product.freeDelivery ? t("modal.deliveryCombo") : t("modal.deliveryRegular")}</div>
        <div class="qv-includes">
          <h4>${t("modal.includesTitle")}</h4>
          <ul>${includesList}</ul>
        </div>
        ${variantsHtml}
        ${
          isQuote
            ? `<a href="${getWaUrl(waText)}" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-block">${t("modal.askWa")}</a>`
            : `
          <div class="qty-row">
            <span class="sort-label">${t("modal.qtyLabel")}</span>
            <div class="qty-stepper">
              <button type="button" id="qvMinus" aria-label="Decrease quantity">−</button>
              <span>${state.qvQty}</span>
              <button type="button" id="qvPlus" aria-label="Increase quantity">+</button>
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-block" id="qvAddBtn">${t("modal.addToCart")}</button>
          <a href="${getWaUrl(waText)}" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-block">${t("modal.directWa")}</a>`
        }
      </div>
    `;

    content.querySelectorAll("[data-variant]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.qvVariantId = btn.dataset.variant;
        renderQuickView();
      });
    });

    const minus = document.getElementById("qvMinus");
    const plus = document.getElementById("qvPlus");
    const addBtn = document.getElementById("qvAddBtn");
    if (minus) {
      minus.addEventListener("click", () => {
        if (state.qvQty > 1) {
          state.qvQty -= 1;
          renderQuickView();
        }
      });
    }
    if (plus) {
      plus.addEventListener("click", () => {
        state.qvQty += 1;
        renderQuickView();
      });
    }
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        addToCart(product.id, state.qvVariantId, state.qvQty);
        closeQuickView();
        openCart();
      });
    }
  }

  // Cart Functions
  function addToCart(productId, variantId, qty) {
    const key = getCartKey(productId, variantId);
    const existing = state.cart.find((item) => item.key === key);
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({ key, productId, variantId, qty });
    }
    saveCart();
    updateCartBadge();
    showToast(t("toast.added"));
  }

  function updateCartBadge() {
    const total = state.cart.reduce((sum, item) => sum + item.qty, 0);
    document.getElementById("cartCount").textContent = String(total);
  }

  function calculateTotals() {
    let subtotal = 0;
    let hasFreeCombo = false;
    let hasQuoteItem = false;

    for (const item of state.cart) {
      const product = getProductById(item.productId);
      if (!product) continue;
      if (product.freeDelivery || product.isCombo) hasFreeCombo = true;
      const unit = getUnitPrice(product, item.variantId);
      if (unit === null) {
        hasQuoteItem = true;
      } else {
        subtotal += unit * item.qty;
      }
    }

    const delivery = state.cart.length === 0 || hasFreeCombo
      ? 0
      : state.area === "dhaka"
        ? CONFIG.deliveryDhaka
        : CONFIG.deliveryOutside;

    return { subtotal, delivery, total: subtotal + delivery, hasFreeCombo, hasQuoteItem };
  }

  function buildOrderMessage(customer) {
    const { subtotal, delivery, total, hasFreeCombo } = calculateTotals();
    const lines = [];

    if (state.lang === "bn") {
      lines.push("Assalamu Alaikum, *Ridoy's Collection* থেকে নতুন অর্ডার:");
      lines.push("");
      state.cart.forEach((item, idx) => {
        const product = getProductById(item.productId);
        if (!product) return;
        const unit = getUnitPrice(product, item.variantId);
        const vLabel = getVariantLabel(product, item.variantId);
        lines.push(`${idx + 1}. ${product.name.bn}${vLabel ? ` (${vLabel})` : ""} × ${item.qty} = ${unit === null ? "দাম জানতে চাই" : formatBDT(unit * item.qty)}`);
      });
      lines.push("");
      lines.push(`সাবটোটাল: ${formatBDT(subtotal)}`);
      lines.push(`ডেলিভারি: ${delivery === 0 ? (hasFreeCombo ? "ফ্রি (কম্বো অফার)" : "৳0") : formatBDT(delivery)}`);
      lines.push(`*সর্বমোট: ${formatBDT(total)}*`);
      lines.push("");
      lines.push(`নাম: ${customer.name}`);
      lines.push(`মোবাইল: ${customer.phone}`);
      lines.push(`ঠিকানা: ${customer.address}`);
      lines.push(`এলাকা: ${state.area === "dhaka" ? "ঢাকার ভেতরে" : "ঢাকার বাইরে"}`);
      lines.push(`পেমেন্ট: ${state.payment}`);
      if (customer.note) lines.push(`নোট: ${customer.note}`);
    } else {
      lines.push("Assalamu Alaikum, New Order for *Ridoy's Collection*:");
      lines.push("");
      state.cart.forEach((item, idx) => {
        const product = getProductById(item.productId);
        if (!product) return;
        const unit = getUnitPrice(product, item.variantId);
        const vLabel = getVariantLabel(product, item.variantId);
        lines.push(`${idx + 1}. ${product.name.en}${vLabel ? ` (${vLabel})` : ""} × ${item.qty} = ${unit === null ? "Quote requested" : formatBDT(unit * item.qty)}`);
      });
      lines.push("");
      lines.push(`Subtotal: ${formatBDT(subtotal)}`);
      lines.push(`Delivery: ${delivery === 0 ? (hasFreeCombo ? "Free (Combo Offer)" : "৳0") : formatBDT(delivery)}`);
      lines.push(`*Total: ${formatBDT(total)}*`);
      lines.push("");
      lines.push(`Name: ${customer.name}`);
      lines.push(`Phone: ${customer.phone}`);
      lines.push(`Address: ${customer.address}`);
      lines.push(`Zone: ${state.area === "dhaka" ? "Inside Dhaka" : "Outside Dhaka"}`);
      lines.push(`Payment: ${state.payment}`);
      if (customer.note) lines.push(`Note: ${customer.note}`);
    }

    return lines.join("\n");
  }

  function openCart() {
    renderCart();
    document.getElementById("cartBackdrop").hidden = false;
    document.getElementById("cartToggle").setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    document.getElementById("cartCloseBtn").focus();
  }

  function closeCart() {
    document.getElementById("cartBackdrop").hidden = true;
    document.getElementById("cartToggle").setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }

  function renderCart() {
    const body = document.getElementById("cartBody");
    if (!state.cart.length) {
      body.innerHTML = `
        <div class="cart-empty">
          <h3>${t("cart.emptyTitle")}</h3>
          <p>${t("cart.emptyDesc")}</p>
          <a href="#shop" class="btn btn-primary" id="cartBrowseBtn">${t("cart.browseBtn")}</a>
        </div>`;
      const browse = document.getElementById("cartBrowseBtn");
      if (browse) browse.addEventListener("click", closeCart);
      return;
    }

    const { subtotal, delivery, total, hasFreeCombo, hasQuoteItem } = calculateTotals();

    const itemsHtml = state.cart
      .map((item) => {
        const product = getProductById(item.productId);
        if (!product) return "";
        const unit = getUnitPrice(product, item.variantId);
        const vLabel = getVariantLabel(product, item.variantId);
        return `
        <div class="cart-item">
          <img src="${product.image}" alt="${product.name[state.lang]}" width="68" height="68" />
          <div class="cart-item-info">
            <div class="cart-item-title">${product.name[state.lang]}</div>
            ${vLabel ? `<div class="cart-item-variant">${vLabel}</div>` : ""}
            <div class="cart-item-foot">
              <div class="qty-stepper">
                <button type="button" data-cminus="${item.key}" aria-label="Decrease quantity">−</button>
                <span>${item.qty}</span>
                <button type="button" data-cplus="${item.key}" aria-label="Increase quantity">+</button>
              </div>
              <span class="cart-item-price">${unit === null ? t("shop.askPrice") : formatBDT(unit * item.qty)}</span>
              <button type="button" class="link-remove" data-cremove="${item.key}">${t("cart.remove")}</button>
            </div>
          </div>
        </div>`;
      })
      .join("");

    body.innerHTML = `
      <div class="cart-items">${itemsHtml}</div>

      <div class="cart-summary">
        <div class="summary-row">
          <span>${t("cart.subtotal")}</span>
          <strong>${formatBDT(subtotal)}</strong>
        </div>
        <div class="summary-row">
          <span>${t("cart.delivery")}</span>
          <strong>${delivery === 0 ? t("cart.free") : formatBDT(delivery)}</strong>
        </div>
        ${hasFreeCombo ? `<div class="free-applied">${t("cart.freeApplied")}</div>` : ""}
        <div class="summary-row total">
          <span>${t("cart.total")}</span>
          <span>${formatBDT(total)}</span>
        </div>
        ${hasQuoteItem ? `<p class="quote-hint">${t("cart.quoteHint")}</p>` : ""}
      </div>

      <form class="checkout-form" id="checkoutForm" novalidate>
        <h3>${t("cart.checkoutTitle")}</h3>
        <div class="form-group">
          <label for="coName">${t("cart.nameLabel")}</label>
          <input type="text" id="coName" placeholder="${t("cart.namePh")}" required />
          <span class="field-error" id="errName"></span>
        </div>
        <div class="form-group">
          <label for="coPhone">${t("cart.phoneLabel")}</label>
          <input type="tel" id="coPhone" placeholder="${t("cart.phonePh")}" required />
          <span class="field-error" id="errPhone"></span>
        </div>
        <div class="form-group">
          <label for="coAddress">${t("cart.addressLabel")}</label>
          <textarea id="coAddress" placeholder="${t("cart.addressPh")}" required></textarea>
          <span class="field-error" id="errAddress"></span>
        </div>
        <div class="form-group">
          <label>${t("cart.areaLabel")}</label>
          <div class="radio-row">
            <label class="radio-pill">
              <input type="radio" name="area" value="dhaka" ${state.area === "dhaka" ? "checked" : ""} />
              <span>${t("cart.areaDhaka")}</span>
            </label>
            <label class="radio-pill">
              <input type="radio" name="area" value="outside" ${state.area === "outside" ? "checked" : ""} />
              <span>${t("cart.areaOutside")}</span>
            </label>
          </div>
        </div>
        <div class="form-group">
          <label>${t("cart.paymentLabel")}</label>
          <div class="radio-row">
            <label class="radio-pill">
              <input type="radio" name="payment" value="COD" ${state.payment === "COD" ? "checked" : ""} />
              <span>${t("cart.payCod")}</span>
            </label>
            <label class="radio-pill">
              <input type="radio" name="payment" value="bKash" ${state.payment === "bKash" ? "checked" : ""} />
              <span>${t("cart.payBkash")}</span>
            </label>
            <label class="radio-pill">
              <input type="radio" name="payment" value="Nagad" ${state.payment === "Nagad" ? "checked" : ""} />
              <span>${t("cart.payNagad")}</span>
            </label>
          </div>
        </div>
        <div class="form-group">
          <label for="coNote">${t("cart.noteLabel")}</label>
          <input type="text" id="coNote" placeholder="${t("cart.notePh")}" />
        </div>
        <button type="submit" class="btn btn-wa btn-block">${t("cart.confirmBtn")}</button>
        <button type="button" class="btn btn-outline btn-block btn-sm" id="copyOrderBtn">${t("cart.copyBtn")}</button>
      </form>
    `;

    // Bind cart quantity & remove
    body.querySelectorAll("[data-cplus]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.cart.find((i) => i.key === btn.dataset.cplus);
        if (item) {
          item.qty += 1;
          saveCart();
          updateCartBadge();
          renderCart();
        }
      });
    });
    body.querySelectorAll("[data-cminus]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.cart.find((i) => i.key === btn.dataset.cminus);
        if (item) {
          if (item.qty > 1) {
            item.qty -= 1;
          } else {
            state.cart = state.cart.filter((i) => i.key !== item.key);
          }
          saveCart();
          updateCartBadge();
          renderCart();
        }
      });
    });
    body.querySelectorAll("[data-cremove]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.cart = state.cart.filter((i) => i.key !== btn.dataset.cremove);
        saveCart();
        updateCartBadge();
        renderCart();
      });
    });

    // Area & payment toggles
    body.querySelectorAll('input[name="area"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        state.area = radio.value;
        const saved = {
          name: document.getElementById("coName")?.value || "",
          phone: document.getElementById("coPhone")?.value || "",
          address: document.getElementById("coAddress")?.value || "",
          note: document.getElementById("coNote")?.value || ""
        };
        renderCart();
        if (document.getElementById("coName")) document.getElementById("coName").value = saved.name;
        if (document.getElementById("coPhone")) document.getElementById("coPhone").value = saved.phone;
        if (document.getElementById("coAddress")) document.getElementById("coAddress").value = saved.address;
        if (document.getElementById("coNote")) document.getElementById("coNote").value = saved.note;
      });
    });

    body.querySelectorAll('input[name="payment"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        state.payment = radio.value;
      });
    });

    function validateCheckout() {
      const name = document.getElementById("coName").value.trim();
      const rawPhone = document.getElementById("coPhone").value.replace(/[\s\-+]/g, "").replace(/^88/, "");
      const address = document.getElementById("coAddress").value.trim();
      const note = document.getElementById("coNote").value.trim();

      let valid = true;
      document.getElementById("errName").textContent = "";
      document.getElementById("errPhone").textContent = "";
      document.getElementById("errAddress").textContent = "";

      if (!name) {
        document.getElementById("errName").textContent = t("cart.errName");
        valid = false;
      }
      if (!/^01[3-9]\d{8}$/.test(rawPhone)) {
        document.getElementById("errPhone").textContent = t("cart.errPhone");
        valid = false;
      }
      if (!address) {
        document.getElementById("errAddress").textContent = t("cart.errAddress");
        valid = false;
      }

      return valid ? { name, phone: rawPhone, address, note } : null;
    }

    document.getElementById("checkoutForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const customer = validateCheckout();
      if (!customer) return;
      const msg = buildOrderMessage(customer);
      showToast(t("toast.waOpening"));
      window.open(getWaUrl(msg), "_blank", "noopener,noreferrer");
    });

    document.getElementById("copyOrderBtn").addEventListener("click", async () => {
      const customer = {
        name: document.getElementById("coName").value.trim() || "-",
        phone: document.getElementById("coPhone").value.trim() || "-",
        address: document.getElementById("coAddress").value.trim() || "-",
        note: document.getElementById("coNote").value.trim()
      };
      const msg = buildOrderMessage(customer);
      try {
        await navigator.clipboard.writeText(msg);
        showToast(t("toast.copied"));
      } catch {
        showToast(t("toast.copyFail"));
      }
    });
  }

  function renderAll() {
    applyStaticTranslations();
    renderCategories();
    renderSpotlight();
    renderCatalog();
    renderFaq();
    updateCartBadge();
    if (!document.getElementById("cartBackdrop").hidden) renderCart();
    if (!document.getElementById("quickViewBackdrop").hidden) renderQuickView();
  }

  // Event Wiring
  document.getElementById("langToggle").addEventListener("click", () => {
    state.lang = state.lang === "bn" ? "en" : "bn";
    localStorage.setItem("rc_lang", state.lang);
    renderAll();
  });

  document.getElementById("searchInput").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderCatalog();
  });

  document.getElementById("sortSelect").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderCatalog();
  });

  document.getElementById("resetFiltersBtn").addEventListener("click", () => {
    state.category = "all";
    state.search = "";
    state.sort = "featured";
    document.getElementById("searchInput").value = "";
    document.getElementById("sortSelect").value = "featured";
    renderCategories();
    renderCatalog();
  });

  document.getElementById("cartToggle").addEventListener("click", openCart);
  document.getElementById("cartCloseBtn").addEventListener("click", closeCart);
  document.getElementById("cartBackdrop").addEventListener("click", (e) => {
    if (e.target.id === "cartBackdrop") closeCart();
  });

  document.getElementById("qvCloseBtn").addEventListener("click", closeQuickView);
  document.getElementById("quickViewBackdrop").addEventListener("click", (e) => {
    if (e.target.id === "quickViewBackdrop") closeQuickView();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!document.getElementById("quickViewBackdrop").hidden) closeQuickView();
      if (!document.getElementById("cartBackdrop").hidden) closeCart();
    }
  });

  // Mobile Menu
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileNav = document.getElementById("mobileNav");
  mobileMenuBtn.addEventListener("click", () => {
    const isHidden = mobileNav.hidden;
    mobileNav.hidden = !isHidden;
    mobileMenuBtn.setAttribute("aria-expanded", String(isHidden));
  });
  mobileNav.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => {
      mobileNav.hidden = true;
      mobileMenuBtn.setAttribute("aria-expanded", "false");
    });
  });

  // Wholesale Inquiry Form
  document.getElementById("wholesaleForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("wsName").value.trim();
    const phone = document.getElementById("wsPhone").value.trim();
    const item = document.getElementById("wsItem").value.trim();
    const qty = document.getElementById("wsQty").value.trim();
    if (!name || !phone || !item) {
      showToast(state.lang === "bn" ? "দয়া করে নাম, ফোন ও পণ্যের তথ্য দিন।" : "Please enter name, phone, and item details.");
      return;
    }
    const msg = state.lang === "bn"
      ? `আসসালামু আলাইকুম, আমি হোলসেল / পাইকারি রেট জানতে চাই:\n• নাম/দোকান: ${name}\n• ফোন: ${phone}\n• পণ্য: ${item}${qty ? `\n• পরিমাণ/বাজেট: ${qty}` : ""}`
      : `Assalamu Alaikum, I'd like to request wholesale pricing:\n• Name/Shop: ${name}\n• Phone: ${phone}\n• Items: ${item}${qty ? `\n• Qty/Budget: ${qty}` : ""}`;
    showToast(t("toast.waOpening"));
    window.open(getWaUrl(msg), "_blank", "noopener,noreferrer");
  });

  // Initial render
  renderAll();
})();
