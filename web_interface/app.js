document.addEventListener("DOMContentLoaded", () => {
  const API_URL = `${window.location.protocol}//${window.location.hostname}:8000`;
  const app = document.querySelector("#app");
  const cartCount = document.querySelector("#cart-count");
  const categoryDropdown = document.querySelector("#category-dropdown");
  const mainNav = document.querySelector(".main-nav");
  const menuToggle = document.querySelector("#menu-toggle");
  const CART_KEY = "noor-foods-cart";
  const EMAIL_KEY = "noor-foods-order-email";
  const categoryImages = {
    Rice: "images/products/rice-grains.webp",
    Flour: "images/products/flour-sacks.webp",
    "Cooking oil": "images/products/sunflower-oil.jpg",
    Spices: "images/products/spices.jpg",
    Lentils: "images/products/lentils.jpg",
    Tea: "images/products/tea.jpg",
    Dairy: "images/products/dairy.jpg",
    Snacks: "images/products/snacks.jpg",
    Beverages: "images/products/beverages.jpg",
    Household: "images/products/household.jpg",
    "Frozen food": "images/products/frozen-food.jpg",
  };
  let categories = [];
  let products = [];
  let cart = readCart();
  let routeVersion = 0;
  let noticeTimer;
  let detailQuantity = 1;
  let orderEmail = localStorage.getItem(EMAIL_KEY) || "";

  function readCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      return Array.isArray(saved)
        ? saved.filter((item) => Number.isInteger(item.product_id) && item.quantity > 0)
        : [];
    } catch (error) {
      console.warn("The saved cart could not be read.", error);
      return [];
    }
  }

  function saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    cartCount.textContent = String(cart.reduce((sum, item) => sum + item.quantity, 0));
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);
  }

  function money(value) {
    return `Rs ${Number(value || 0).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
  }

  async function fetchJson(url, options = {}) {
    const response = await fetch(`${API_URL}${url}`, {
      headers: { "Content-Type": "application/json", ...options.headers },
      ...options,
    });
    if (!response.ok) {
      let message = `The service returned ${response.status}.`;
      try {
        const body = await response.json();
        if (typeof body.detail === "string") message = body.detail;
      } catch (error) {
        console.warn("The API returned an unreadable error response.", error);
      }
      throw new Error(message);
    }
    return response.status === 204 ? null : response.json();
  }

  function route() {
    const match = window.location.hash.match(/^#\/([^/?#]*)(?:\/(\d+))?/);
    return { name: match?.[1] || "", id: match?.[2] ? Number(match[2]) : null };
  }

  function categoryFor(product) {
    return categories.find((category) => category.category_id === product.category_id);
  }

  function imageFor(product) {
    if (product.image_path) return product.image_path;
    return categoryImages[categoryFor(product)?.name] || "images/products/rice-grains.webp";
  }

  function imageMarkup(product, extraClass = "") {
    const source = escapeHtml(imageFor(product));
    const alt = escapeHtml(product.name || "Noor Foods grocery");
    return `<img class="product-image ${extraClass}" src="${source}" alt="${alt}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'image-fallback',textContent:'✦',role:'img','aria-label':'Image unavailable'}))">`;
  }

  function setNotice(message, isError = false) {
    document.querySelector(".notice")?.remove();
    const notice = document.createElement("div");
    notice.className = `notice${isError ? " error" : ""}`;
    notice.setAttribute("role", "status");
    notice.textContent = message;
    document.body.append(notice);
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => notice.remove(), 3000);
  }

  function showError(message) {
    app.innerHTML = `<section class="page-shell page-intro"><p class="eyebrow">A small pause</p><h1 class="page-title">We couldn't load that just now.</h1><p class="page-description">${escapeHtml(message)}</p><button class="button" data-action="retry">Try again</button></section>`;
  }

  function renderCategoryDropdown() {
    categoryDropdown.innerHTML = categories.map((category) =>
      `<a href="#/category/${category.category_id}">${escapeHtml(category.name)}</a>`
    ).join("");
  }

  function setCurrentNavigation(name) {
    for (const link of mainNav.querySelectorAll(":scope > a")) {
      const href = link.getAttribute("href");
      const active = name === "" ? href === "#/" :
        name === "new" ? href === "#/new" :
          name === "orders" ? href === "#/orders" :
            name === "products" || name === "category" || name === "product" ? href === "#/products" :
              name === "categories" ? href === "#/categories" : false;
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
  }

  function stockLabel(product) {
    if (product.is_discontinued) return ["No longer sold", "out"];
    if (!product.stock_quantity) return ["Currently unavailable", "out"];
    if (product.stock_quantity < 20) return [`Only ${product.stock_quantity} left`, "low"];
    return ["Ready to ship", ""];
  }

  function productCard(product, index = 0) {
    const category = categoryFor(product)?.name || "Pantry";
    const [stock, stockClass] = stockLabel(product);
    const unavailable = product.is_discontinued || product.stock_quantity < 1;
    const badge = new Date(`${product.added_on}T00:00:00`) > new Date(Date.now() - 60 * 86400000)
      ? '<span class="product-badge">Just in</span>'
      : "";
    return `<article class="product-card" style="animation-delay:${Math.min(index, 9) * 35}ms">
      <div class="product-image-wrap" data-action="open-product" data-id="${product.product_id}">
        ${imageMarkup(product)}${badge}
        <button class="quick-add" type="button" aria-label="Add ${escapeHtml(product.name)} to cart" data-action="add-cart" data-id="${product.product_id}" ${unavailable ? "disabled" : ""}>+</button>
      </div>
      <div class="product-content">
        <p class="product-category">${escapeHtml(category)}</p>
        <p class="product-brand-name">${escapeHtml(product.attributes?.brand || "Noor Select")}</p>
        <h3 class="product-title" data-action="open-product" data-id="${product.product_id}">${escapeHtml(product.name)}</h3>
        <div class="product-meta"><p class="product-price">${money(product.unit_price)}</p><span class="product-size">${escapeHtml(product.attributes?.size || "")}</span></div>
        <p class="product-stock ${stockClass}">${stock}</p>
      </div>
    </article>`;
  }

  function sectionHeading(title, copy, linkHref = "", linkText = "") {
    return `<div class="section-heading-row"><div><h2>${title}</h2><p>${copy}</p></div>${linkHref ? `<a class="text-link" href="${linkHref}">${linkText} <span aria-hidden="true">→</span></a>` : ""}</div>`;
  }

  function renderTicker() {
    return `<div class="hero-highlights"><div><strong>✳</strong><span>11+<small>thoughtful aisles</small></span></div><i></i><div><strong>♡</strong><span>60+<small>pantry favourites</small></span></div><i></i><div><strong>↗</strong><span>13<small>delivery cities</small></span></div></div>`;
  }

  function categoryTiles() {
    return categories.map((category, index) => {
      const firstProduct = products.find((product) => product.category_id === category.category_id);
      const image = escapeHtml(firstProduct ? imageFor(firstProduct) : categoryImages[category.name] || categoryImages.Rice);
      const productCount = products.filter((product) => product.category_id === category.category_id).length;
      return `<a class="category-tile" href="#/category/${category.category_id}" style="animation-delay:${index * 35}ms">
        <img src="${image}" alt="" loading="lazy" onerror="this.style.display='none'">
        <span>${escapeHtml(category.name)}<small>${productCount} favourites &nbsp;→</small></span>
      </a>`;
    }).join("");
  }

  async function renderHome(version) {
    const latest = await fetchJson("/products/new-arrivals?limit=8");
    if (version !== routeVersion) return;
    const featured = latest.length ? latest : products.slice(0, 8);
    app.innerHTML = `
      <section class="hero">
        <div class="hero-copy"><p class="eyebrow"><span class="hero-spark">✳</span> YOUR PANTRY, WITH A LITTLE MORE LOVE</p>
          <h1>Experience <em>fresh picks</em> like never before.</h1>
          <p>Discover the brands you love, pantry staples you trust and something delicious for every day. Thoughtfully picked, delivered with Noor care.</p>
          <div class="hero-actions"><a class="button hero-button" href="#/products">Shop the collection <span aria-hidden="true">↗</span></a><a class="hero-secondary" href="#/categories">Find your favourites <span aria-hidden="true">→</span></a></div>
          <div class="hero-proof"><span class="proof-stars">★★★★★</span><span><strong>Everyday goodness.</strong> Loved in kitchens near you.</span></div>
        </div>
        <div class="hero-art" aria-label="A fresh meal made from everyday ingredients">
          <span class="hero-orbit"></span>
          <img class="hero-image" src="images/products/fresh-table.jpg" alt="A colourful fresh bowl made with good ingredients">
          <div class="hero-note hero-note-top"><span>✳</span> GOODNESS IN EVERY BITE</div>
          <div class="hero-label"><strong>Fresh.</strong><span>Picked with<br>a little love.</span></div>
          <div class="hero-brand-chip"><img src="${escapeHtml(imageFor(featured[0] || products[0]))}" alt=""><span><small>MEET YOUR NEW FAVOURITE</small><strong>${escapeHtml(featured[0]?.attributes?.brand || featured[0]?.name || "Noor Foods")}</strong></span></div>
        </div>
      </section>
      ${renderTicker()}
      <section class="popular-section">
        <div class="page-shell">
          <div class="popular-heading"><div><p class="eyebrow">THE GOOD STUFF</p><h2>Discover our most-loved<br>pantry favourites.</h2><p>Great brands. Everyday staples. All in one happy place.</p></div><a class="button button-outline" href="#/products">Explore all products <span aria-hidden="true">↗</span></a></div>
          <div class="product-strip popular-strip">${featured.map(productCard).join("") || '<div class="empty-state">New favourites are on the way.</div>'}</div>
        </div>
      </section>
      <section class="section category-section page-shell">
        ${sectionHeading("A good day starts in the pantry.", "Explore the aisles and brands that make everyday cooking feel special.", "#/categories", "See all categories")}
        <div class="category-grid">${categoryTiles()}</div>
      </section>
      <section class="about-section page-shell">
        <div class="about-photo"><img src="images/products/spices.jpg" alt="Freshly selected spices for home cooking" loading="lazy"><span class="about-photo-stamp"><strong>NOOR</strong><small>GOOD FOOD<br>GOOD MOOD</small></span></div>
        <div class="about-copy"><p class="eyebrow">A LITTLE ABOUT US</p><h2>Crafting memorable moments, one meal at a time.</h2><p>From the first cup of chai to that one more helping, the best moments happen around the table. We bring together trusted names and thoughtfully chosen essentials to make them a little more delicious.</p><a class="text-link" href="#/categories">Get to know our pantry <span aria-hidden="true">→</span></a></div>
      </section>
      <section class="why-section">
        <div class="page-shell"><div class="why-heading"><p class="eyebrow">A LITTLE NOOR DIFFERENCE</p><h2>Good things, for good reason.</h2><p>The ingredients matter. So does the way they get to your home.</p></div>
          <div class="why-grid">
            <article class="why-card"><span class="why-icon">✳</span><h3>Brands you know & love</h3><p>Explore familiar favourites and trusted labels, all in one thoughtful pantry.</p></article>
            <article class="why-card"><span class="why-icon">♡</span><h3>Picked for everyday</h3><p>Daily staples and special treats, made easy to find and lovely to bring home.</p></article>
            <article class="why-card"><span class="why-icon">↗</span><h3>At your doorstep</h3><p>Place your order in a few taps and enjoy delivery across cities we serve.</p></article>
          </div>
        </div>
      </section>
      <section class="section new-arrivals-section page-shell">
        ${sectionHeading("Say hello to something new.", "The latest additions to our shelves, ready to find a place in your kitchen.", "#/new", "See new arrivals")}
        <div class="new-arrival-feature">${featured.slice(0, 3).map(productCard).join("")}</div>
      </section>
      <section class="reviews-section page-shell">
        <div class="reviews-heading"><p class="eyebrow">KIND WORDS, FULL HEARTS</p><h2>What people are saying...</h2><p>Good food has a way of bringing us together.</p></div>
        <div class="reviews-grid">
          <blockquote><span class="review-stars">★★★★★</span><p>“Finally, my favourite pantry brands all in one place. The experience was simple and my order arrived beautifully.”</p><footer>— A happy Noor customer</footer></blockquote>
          <blockquote><span class="review-stars">★★★★★</span><p>“Found everything for the weekly shop without hopping between stores. I’ll definitely be back for my next pantry restock.”</p><footer>— A happy Noor customer</footer></blockquote>
          <blockquote><span class="review-stars">★★★★★</span><p>“Love how easy it is to browse by category. The new arrivals are a lovely surprise every time I visit.”</p><footer>— A happy Noor customer</footer></blockquote>
        </div>
      </section>`;
    app.insertAdjacentHTML("beforeend", `<section class="contact-banner"><div class="contact-banner-inner"><div><p class="eyebrow">YOUR NEXT GOOD MEAL IS CLOSER</p><h2>Ready to fill your pantry with good things?</h2><p>Find familiar favourites, discover something new and get the good stuff delivered.</p></div><a class="button contact-button" href="#/products">Let's fill that basket <span aria-hidden="true">↗</span></a></div></section>`);
  }

  function productToolbar(title, copy) {
    return `<div class="toolbar">
      <div class="toolbar-copy"><h1 class="page-title">${title}</h1><p>${copy}</p><span class="result-count" id="result-count"></span></div>
      <form class="filter-bar" id="filter-form">
        <input class="search-box" name="search" type="search" value="${escapeHtml(new URLSearchParams(location.hash.split("?")[1] || "").get("q") || "")}" placeholder="Search pantry favourites" aria-label="Search products">
        <input class="filter-price" name="max_price" type="number" min="0" placeholder="Max Rs" aria-label="Maximum price">
        <select class="filter-select" name="sort" aria-label="Sort products"><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select>
        <label class="stock-filter"><input name="in_stock" type="checkbox"> In stock</label>
        <button class="button" type="submit">Search</button>
      </form>
    </div><div class="product-grid" id="product-grid"></div>`;
  }

  async function renderCatalog(version, selectedCategory = null, arrivals = false) {
    const category = categories.find((item) => item.category_id === selectedCategory);
    const title = arrivals ? "New arrivals" : category ? category.name : "The good stuff";
    const copy = arrivals
      ? "The latest additions to our shelves, ready to find a place in your kitchen."
      : category ? `A little goodness from our ${category.name.toLowerCase()} collection.` :
        "Browse the whole Noor Foods pantry, from daily essentials to little treats.";
    app.innerHTML = `<section class="page-shell page-intro"><p class="eyebrow">${arrivals ? "Fresh from our shelves" : category ? "Shop by category" : "The Noor Foods collection"}</p><p class="page-description">${escapeHtml(copy)}</p></section><section class="page-shell catalog">${productToolbar(title, copy)}</section>`;

    const form = app.querySelector("#filter-form");
    const params = new URLSearchParams({ limit: "100" });
    if (selectedCategory) params.set("category_id", String(selectedCategory));
    if (arrivals) params.set("limit", "100");
    const search = new URLSearchParams(location.hash.split("?")[1] || "").get("q");
    if (search) params.set("search", search);
    const maxPrice = new URLSearchParams(location.hash.split("?")[1] || "").get("max_price");
    if (maxPrice) params.set("max_price", maxPrice);
    if (new URLSearchParams(location.hash.split("?")[1] || "").get("stock") === "1") params.set("in_stock", "true");
    const listed = arrivals
      ? await fetchJson(`/products/new-arrivals?limit=12`)
      : await fetchJson(`/products?${params}`);
    if (version !== routeVersion) return;
    const query = search?.trim().toLowerCase();
    let visible = query && arrivals
      ? listed.filter((product) => `${product.name} ${product.description || ""}`.toLowerCase().includes(query))
      : listed;
    if (maxPrice && arrivals) visible = visible.filter((product) => Number(product.unit_price) <= Number(maxPrice));
    if (params.get("in_stock") === "true" && arrivals) visible = visible.filter((product) => product.stock_quantity > 0 && !product.is_discontinued);
    const sort = new URLSearchParams(location.hash.split("?")[1] || "").get("sort");
    if (sort === "price-low") visible = [...visible].sort((a, b) => Number(a.unit_price) - Number(b.unit_price));
    if (sort === "price-high") visible = [...visible].sort((a, b) => Number(b.unit_price) - Number(a.unit_price));
    const grid = app.querySelector("#product-grid");
    const count = app.querySelector("#result-count");
    count.textContent = `${visible.length} ${visible.length === 1 ? "good thing" : "good things"}`;
    grid.innerHTML = visible.length
      ? visible.map(productCard).join("")
      : `<div class="empty-state"><h2>Nothing on this shelf just yet.</h2><p>Try another search or explore a different aisle.</p><a class="button secondary" href="#/products">Browse all products</a></div>`;
    const filterForm = app.querySelector("#filter-form");
    filterForm.elements.sort.value = sort || "featured";
    filterForm.elements.max_price.value = maxPrice || "";
    filterForm.elements.in_stock.checked = params.get("in_stock") === "true";
    filterForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const values = new FormData(filterForm);
      const queryParams = new URLSearchParams();
      if (values.get("search")) queryParams.set("q", String(values.get("search")).trim());
      if (values.get("max_price")) queryParams.set("max_price", String(values.get("max_price")));
      if (values.get("sort") && values.get("sort") !== "featured") queryParams.set("sort", String(values.get("sort")));
      if (values.get("in_stock")) queryParams.set("stock", "1");
      const routeName = arrivals ? "/new" : selectedCategory ? `/category/${selectedCategory}` : "/products";
      window.location.hash = `#${routeName}${queryParams.size ? `?${queryParams}` : ""}`;
    });
  }

  async function renderCategories(version) {
    const listing = await fetchJson("/products?limit=100");
    if (version !== routeVersion) return;
    products = listing;
    const counts = new Map();
    for (const product of listing) counts.set(product.category_id, (counts.get(product.category_id) || 0) + 1);
    app.innerHTML = `
      <section class="page-shell page-intro">
        <p class="eyebrow">Find your favourite aisle</p>
        <h1 class="page-title">A little goodness for every shelf.</h1>
        <p class="page-description">Explore the Noor Foods collection by category and find what your kitchen needs today.</p>
      </section>
      <section class="page-shell category-manager" aria-labelledby="category-manager-title">
        <div class="category-manager-heading">
          <div>
            <p class="eyebrow">YOUR PANTRY AISLES</p>
            <h2 id="category-manager-title">Manage categories</h2>
          </div>
          <form id="category-create-form" class="category-create-form">
            <label class="sr-only" for="category-create-name">New category name</label>
            <input id="category-create-name" name="name" type="text" minlength="2" maxlength="80" placeholder="New category name" required>
            <button class="button" type="submit">Add category</button>
          </form>
        </div>
        <div class="category-grid category-management-grid">
          ${categories.map((category, index) => `
            <article class="category-admin-card" style="animation:rise-in .4s ${index * 30}ms both">
              <a class="category-tile" href="#/category/${category.category_id}">
                <img src="${escapeHtml(categoryImages[category.name] || categoryImages.Rice)}" alt="" loading="lazy" onerror="this.style.display='none'">
                <span>${escapeHtml(category.name)}<small>${counts.get(category.category_id) || 0} products &nbsp;→</small></span>
              </a>
              <div class="category-admin-actions">
                <button class="category-edit-button" type="button" data-action="edit-category" data-id="${category.category_id}" data-name="${escapeHtml(category.name)}">Edit</button>
                <button class="category-delete-button" type="button" data-action="delete-category" data-id="${category.category_id}" data-name="${escapeHtml(category.name)}">Delete</button>
              </div>
            </article>
          `).join("")}
        </div>
      </section>
      <dialog class="category-edit-dialog" id="category-edit-dialog" aria-labelledby="category-edit-title">
        <form id="category-edit-form" class="category-edit-form">
          <p class="eyebrow">UPDATE YOUR AISLE</p>
          <h2 id="category-edit-title">Edit category</h2>
          <input id="category-edit-id" name="category_id" type="hidden">
          <label for="category-edit-name">Category name</label>
          <input id="category-edit-name" name="name" type="text" minlength="2" maxlength="80" required>
          <div class="category-dialog-actions">
            <button class="category-edit-button" type="button" data-action="close-category-dialog">Cancel</button>
            <button class="button" type="submit">Save changes</button>
          </div>
        </form>
      </dialog>`;
  }

  async function renderProductDetail(version, productId) {
    let product = products.find((item) => item.product_id === productId);
    if (!product) product = await fetchJson(`/products/${productId}`);
    if (version !== routeVersion) return;
    const [stock, stockClass] = stockLabel(product);
    const category = categoryFor(product)?.name || "Pantry";
    detailQuantity = 1;
    app.innerHTML = `<section class="page-shell"><div class="product-detail">
      <div>${imageMarkup(product, "detail-image")}</div>
      <div class="detail-copy"><p class="eyebrow"><a href="#/category/${product.category_id}">${escapeHtml(category)}</a> &nbsp;·&nbsp; ${escapeHtml(product.sku)}</p>
        <h1 class="page-title">${escapeHtml(product.name)}</h1>
        <p class="detail-price">${money(product.unit_price)}</p>
        <p class="detail-description">${escapeHtml(product.description || "A thoughtfully chosen Noor Foods favourite, selected to bring a little more goodness to your everyday kitchen.")}</p>
        <p class="detail-stock ${stockClass}">${stock}${product.attributes?.size ? ` · ${escapeHtml(product.attributes.size)}` : ""}</p>
        <div class="detail-actions"><div class="quantity-control"><button type="button" data-action="detail-quantity" data-step="-1" aria-label="Decrease quantity">−</button><span id="detail-quantity">1</span><button type="button" data-action="detail-quantity" data-step="1" aria-label="Increase quantity">+</button></div><button class="button" data-action="add-cart" data-id="${product.product_id}" data-quantity="detail" ${product.stock_quantity < 1 || product.is_discontinued ? "disabled" : ""}>Add to cart <span aria-hidden="true">→</span></button></div>
        <p class="page-description">Carefully packed and delivered with a little Noor care.</p>
      </div>
    </div></section>`;
  }

  function subtotal() {
    return cart.reduce((sum, item) => sum + Number(item.unit_price) * item.quantity, 0);
  }

  function summaryCard(includeButton, isEmpty = false) {
    const delivery = isEmpty ? 0 : 150;
    const freeDelivery = subtotal() >= 5000 && subtotal() > 0;
    return `<aside class="summary-card"><h2>Your basket</h2>
      <div class="summary-line"><span>Subtotal</span><strong>${money(subtotal())}</strong></div>
      <div class="summary-line"><span>Delivery</span><strong>${freeDelivery || isEmpty ? (isEmpty ? money(0) : "On us") : money(delivery)}</strong></div>
      <div class="summary-line total"><span>Total</span><strong>${money(subtotal() + (freeDelivery || isEmpty ? 0 : delivery))}</strong></div>
      ${includeButton ? `<a class="button" href="#/checkout">Continue to checkout <span aria-hidden="true">→</span></a>` : ""}
      <p class="fine-print">Secure checkout · Cash on delivery</p></aside>`;
  }

  function renderCart() {
    if (!cart.length) {
      app.innerHTML = `<section class="page-shell page-intro"><p class="eyebrow">Your Noor basket</p><h1 class="page-title">A little space for goodness.</h1><p class="page-description">Your cart is waiting for something lovely.</p></section><section class="page-shell catalog"><div class="empty-state"><h2>Your basket is still empty.</h2><p>Browse the pantry and add a few everyday favourites.</p><a class="button" href="#/products">Explore products <span aria-hidden="true">→</span></a></div></section>`;
      return;
    }
    app.innerHTML = `<section class="page-shell page-intro"><p class="eyebrow">Your Noor basket</p><h1 class="page-title">Good things, gathered.</h1><p class="page-description">A quick look at everything in your basket.</p></section><section class="page-shell cart-layout"><div class="content-panel">${cart.map((item) => `<article class="cart-row">
      <a href="#/product/${item.product_id}">${imageMarkup(item, "cart-thumb")}</a>
      <div><h3><a href="#/product/${item.product_id}">${escapeHtml(item.name)}</a></h3><p>${money(item.unit_price)} each</p><div class="quantity-control"><button type="button" data-action="cart-quantity" data-id="${item.product_id}" data-step="-1" aria-label="Decrease quantity">−</button><span>${item.quantity}</span><button type="button" data-action="cart-quantity" data-id="${item.product_id}" data-step="1" aria-label="Increase quantity">+</button></div></div>
      <div class="cart-row-end"><strong>${money(Number(item.unit_price) * item.quantity)}</strong><button class="remove-link" data-action="remove-cart" data-id="${item.product_id}">Remove</button></div>
    </article>`).join("")}</div>${summaryCard(true)}</section>`;
  }

  async function renderCheckout(version) {
    if (!cart.length) {
      renderCart();
      return;
    }
    const cities = await fetchJson("/cities");
    if (version !== routeVersion) return;
    app.innerHTML = `<section class="page-shell page-intro"><p class="eyebrow">Almost home</p><h1 class="page-title">Let's get this goodness to you.</h1><p class="page-description">Add your delivery details and we'll take it from here.</p></section><section class="page-shell checkout-layout">
      <form id="checkout-form" class="content-panel">
        <h2 class="checkout-heading">Delivery details</h2><p id="checkout-error" class="form-error" hidden></p>
        <div class="form-grid">
          <div class="form-field"><label for="checkout-name">Full name</label><input id="checkout-name" class="form-control" name="full_name" required minlength="2" autocomplete="name"></div>
          <div class="form-field"><label for="checkout-email">Email address</label><input id="checkout-email" class="form-control" type="email" name="email" required autocomplete="email" value="${escapeHtml(orderEmail)}"></div>
          <div class="form-field"><label for="checkout-phone">Phone number</label><input id="checkout-phone" class="form-control" name="phone" type="tel" autocomplete="tel" placeholder="03xx xxxxxxx"></div>
          <div class="form-field"><label for="checkout-city">Delivery city</label><select id="checkout-city" class="form-control" name="city_id" required><option value="">Choose your city</option>${cities.map((city) => `<option value="${city.city_id}">${escapeHtml(city.name)}</option>`).join("")}</select></div>
          <div class="form-field full"><label for="checkout-address">Street address</label><textarea id="checkout-address" class="form-control" name="delivery_address" required minlength="6" maxlength="300" rows="3" autocomplete="street-address" placeholder="House, street, neighbourhood"></textarea></div>
          <div class="form-field full"><label>Payment</label><div class="form-control" aria-label="Payment method">Cash on delivery · Pay when your order arrives</div></div>
          <div class="form-field full"><button class="button" type="submit">Place order <span aria-hidden="true">→</span></button></div>
        </div>
      </form>${summaryCard(false)}
    </section>`;
  }

  function renderOrdersForm(message = "") {
    return `<section class="page-shell page-intro"><p class="eyebrow">A good thing is on its way</p><h1 class="page-title">Your orders, all in one place.</h1><p class="page-description">Enter the email you used at checkout to find your Noor Foods order history.</p>
      <form class="orders-form" id="orders-form"><label class="sr-only" for="orders-email">Email used for your order</label><input class="form-control" id="orders-email" name="email" type="email" required placeholder="you@example.com" value="${escapeHtml(orderEmail)}"><button class="button" type="submit">Find my orders</button></form>
      ${message ? `<p class="page-description" role="status">${escapeHtml(message)}</p>` : ""}
      <div id="order-results"></div></section>`;
  }

  function renderOrderCards(orders) {
    const target = app.querySelector("#order-results");
    if (!orders.length) {
      target.innerHTML = `<div class="empty-state"><h2>No orders found yet.</h2><p>When you place an order with this email, it will show up here.</p><a class="button secondary" href="#/products">Browse the pantry</a></div>`;
      return;
    }
    target.innerHTML = orders.map((order) => {
      const date = new Date(order.ordered_at).toLocaleDateString("en-PK", { year: "numeric", month: "short", day: "numeric" });
      return `<article class="order-card"><div class="order-head"><div><h3>Order #${order.order_id}</h3><p class="order-date">${date} · ${order.items.length} ${order.items.length === 1 ? "item" : "items"}</p></div><span class="order-status">${escapeHtml(order.status.replaceAll("_", " "))}</span></div>
        ${order.delivery_city || order.delivery_address ? `<p class="order-date">${escapeHtml(order.delivery_address || "")}${order.delivery_city ? ` · ${escapeHtml(order.delivery_city)}` : ""}</p>` : ""}
        <div class="order-items">${order.items.map((item) => `<div class="order-item"><span>${escapeHtml(item.product_name)} × ${item.quantity}</span><strong>${money(Number(item.unit_price) * item.quantity)}</strong></div>`).join("")}</div>
        <div class="order-total"><span>Total including delivery</span><strong>${money(order.total)}</strong></div></article>`;
    }).join("");
  }

  async function renderOrderHistory(version) {
    app.innerHTML = renderOrdersForm();
    const form = app.querySelector("#orders-form");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const email = new FormData(form).get("email").toString().trim();
      orderEmail = email;
      localStorage.setItem(EMAIL_KEY, email);
      const target = app.querySelector("#order-results");
      target.innerHTML = `<div class="loading-screen"><span class="loader"></span><p>Looking for your orders...</p></div>`;
      try {
        const orders = await fetchJson(`/orders?email=${encodeURIComponent(email)}`);
        if (version === routeVersion) renderOrderCards(orders);
      } catch (error) {
        if (version === routeVersion) target.innerHTML = `<div class="form-error" role="alert">${escapeHtml(error.message)}</div>`;
      }
    });
    if (orderEmail) {
      try {
        const orders = await fetchJson(`/orders?email=${encodeURIComponent(orderEmail)}`);
        if (version === routeVersion) renderOrderCards(orders);
      } catch (error) {
        if (version === routeVersion) app.querySelector("#order-results").innerHTML = `<div class="form-error" role="alert">${escapeHtml(error.message)}</div>`;
      }
    }
  }

  async function renderRoute() {
    const version = ++routeVersion;
    const current = route();
    const query = new URLSearchParams(location.hash.split("?")[1] || "");
    setCurrentNavigation(current.name);
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    try {
      if (current.name === "" ) await renderHome(version);
      else if (current.name === "categories") await renderCategories(version);
      else if (current.name === "category") await renderCatalog(version, current.id, false);
      else if (current.name === "new") await renderCatalog(version, null, true);
      else if (current.name === "product" && current.id) await renderProductDetail(version, current.id);
      else if (current.name === "cart") renderCart();
      else if (current.name === "checkout") await renderCheckout(version);
      else if (current.name === "orders") await renderOrderHistory(version);
      else await renderCatalog(version, null, false);
      if (version === routeVersion && query.has("order")) {
        app.querySelector(".page-intro")?.insertAdjacentHTML(
          "afterbegin",
          `<div class="order-confirmation" role="status"><strong>Your order is in.</strong><span> Order #${escapeHtml(query.get("order"))} has been placed.</span></div>`,
        );
      }
    } catch (error) {
      if (version === routeVersion) {
        console.error("Could not render the current Noor Foods page.", error);
        showError(error.message);
      }
    }
    document.title = current.name === "orders" ? "Your orders | Noor Foods" :
      current.name === "cart" ? "Your cart | Noor Foods" :
        current.name === "new" ? "New arrivals | Noor Foods" : "Noor Foods — Good food, closer to home";
  }

  async function addToCart(productId, quantity = 1) {
    let product = products.find((item) => item.product_id === productId);
    if (!product) product = await fetchJson(`/products/${productId}`);
    if (product.is_discontinued || product.stock_quantity < 1) {
      setNotice("That item is not available right now.", true);
      return;
    }
    const current = cart.find((item) => item.product_id === productId);
    const requested = (current?.quantity || 0) + quantity;
    if (requested > product.stock_quantity || requested > 99) {
      setNotice(`Only ${product.stock_quantity} available for ${product.name}.`, true);
      return;
    }
    if (current) current.quantity = requested;
    else cart.push({ ...product, quantity });
    saveCart();
    setNotice(`${product.name} added to your basket.`);
  }

  function changeCartQuantity(productId, step) {
    const item = cart.find((entry) => entry.product_id === productId);
    if (!item) return;
    const next = item.quantity + step;
    if (next < 1) cart = cart.filter((entry) => entry.product_id !== productId);
    else if (next > 99) setNotice("A maximum of 99 of each item is allowed.", true);
    else item.quantity = next;
    saveCart();
    renderRoute();
  }

  app.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    const productId = Number(button.dataset.id);
    try {
      if (action === "add-cart") {
        const quantity = button.dataset.quantity === "detail" ? detailQuantity : 1;
        await addToCart(productId, quantity);
      } else if (action === "open-product") {
        window.location.hash = `#/product/${productId}`;
      } else if (action === "cart-quantity") {
        changeCartQuantity(productId, Number(button.dataset.step));
      } else if (action === "remove-cart") {
        cart = cart.filter((item) => item.product_id !== productId);
        saveCart();
        renderRoute();
      } else if (action === "detail-quantity") {
        detailQuantity = Math.max(1, Math.min(99, detailQuantity + Number(button.dataset.step)));
        app.querySelector("#detail-quantity").textContent = String(detailQuantity);
      } else if (action === "edit-category") {
        app.querySelector("#category-edit-id").value = button.dataset.id;
        app.querySelector("#category-edit-name").value = button.dataset.name;
        app.querySelector("#category-edit-dialog").showModal();
        app.querySelector("#category-edit-name").focus();
      } else if (action === "close-category-dialog") {
        app.querySelector("#category-edit-dialog").close();
      } else if (action === "delete-category") {
        const categoryName = button.dataset.name;
        if (!window.confirm(`Delete "${categoryName}"? Categories used by products or order history cannot be deleted.`)) return;
        await fetchJson(`/categories/${button.dataset.id}`, { method: "DELETE" });
        categories = await fetchJson("/categories");
        renderCategoryDropdown();
        await renderRoute();
        setNotice(`${categoryName} category deleted.`);
      } else if (action === "retry") {
        await renderRoute();
      }
    } catch (error) {
      setNotice(error.message, true);
    }
  });

  app.addEventListener("submit", async (event) => {
    const form = event.target;
    if (form.id === "category-create-form" || form.id === "category-edit-form") {
      event.preventDefault();
      const values = new FormData(form);
      const categoryId = values.get("category_id");
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      try {
        await fetchJson(categoryId ? `/categories/${categoryId}` : "/categories", {
          method: categoryId ? "PATCH" : "POST",
          body: JSON.stringify({ name: String(values.get("name")).trim() }),
        });
        if (form.id === "category-edit-form") app.querySelector("#category-edit-dialog").close();
        categories = await fetchJson("/categories");
        renderCategoryDropdown();
        await renderRoute();
        setNotice(categoryId ? "Category updated." : "Category added.");
      } catch (error) {
        setNotice(error.message, true);
      } finally {
        submit.disabled = false;
      }
      return;
    }
    if (form.id !== "checkout-form") return;
    event.preventDefault();
    const errorPanel = form.querySelector("#checkout-error");
    const submit = form.querySelector('button[type="submit"]');
    errorPanel.hidden = true;
    submit.disabled = true;
    submit.textContent = "Placing your order...";
    const values = new FormData(form);
    try {
      const order = await fetchJson("/orders", {
        method: "POST",
        body: JSON.stringify({
          full_name: values.get("full_name"),
          email: values.get("email"),
          phone: values.get("phone") || null,
          city_id: Number(values.get("city_id")),
          delivery_address: values.get("delivery_address"),
          items: cart.map((item) => ({ product_id: item.product_id, quantity: item.quantity })),
        }),
      });
      orderEmail = values.get("email").toString().trim();
      localStorage.setItem(EMAIL_KEY, orderEmail);
      cart = [];
      saveCart();
      window.location.hash = `#/orders?order=${order.order_id}`;
    } catch (error) {
      errorPanel.textContent = error.message;
      errorPanel.hidden = false;
      submit.disabled = false;
      submit.innerHTML = 'Place order <span aria-hidden="true">→</span>';
    }
  });

  menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  document.querySelector(".nav-category").addEventListener("click", (event) => {
    if (window.matchMedia("(max-width: 720px)").matches) {
      event.preventDefault();
      event.currentTarget.parentElement.classList.toggle("open");
    }
  });
  window.addEventListener("hashchange", renderRoute);
  saveCart();

  async function start() {
    try {
      categories = await fetchJson("/categories");
      renderCategoryDropdown();
      products = await fetchJson("/products?limit=100");
      await renderRoute();
    } catch (error) {
      console.error("Noor Foods could not connect to its API.", error);
      showError("Please check that Noor Foods API and database services are running, then try again.");
    }
  }

  start();
});
