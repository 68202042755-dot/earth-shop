const seedProducts = [
  { id: "pass-ultimate", name: "Xbox Game Pass Ultimate 1 เดือน", category: "Game Pass", price: 399, stock: 12, tag: "POPULAR", image: "assets/xbox.svg" },
  { id: "steam-500", name: "Steam Wallet Code 500 บาท", category: "บัตรเติมเงิน", price: 500, stock: 8, tag: "TOP UP", image: "assets/steam.svg" },
  { id: "ps-plus", name: "PlayStation Plus Extra 1 เดือน", category: "Membership", price: 329, stock: 5, tag: "MEMBERSHIP", image: "assets/playstation.svg" },
  { id: "eshop-1000", name: "Nintendo eShop Card 1,000 บาท", category: "บัตรเติมเงิน", price: 1000, stock: 3, tag: "GIFT CARD", image: "assets/nintendo.svg" },
  { id: "pass-core", name: "Xbox Game Pass Core 3 เดือน", category: "Game Pass", price: 599, stock: 7, tag: "3 MONTHS", image: "assets/xbox.svg" },
  { id: "steam-1000", name: "Steam Wallet Code 1,000 บาท", category: "บัตรเติมเงิน", price: 1000, stock: 4, tag: "TOP UP", image: "assets/steam.svg" },
  { id: "ps-essential", name: "PlayStation Plus Essential 3 เดือน", category: "Membership", price: 699, stock: 6, tag: "3 MONTHS", image: "assets/playstation.svg" },
  { id: "game-credit", name: "Game Credit เติมเงิน 300 บาท", category: "บัตรเติมเงิน", price: 300, stock: 0, tag: "OUT OF STOCK", image: "assets/steam.svg" }
];

const additionalProducts = [
  { id: "pass-ultimate-3m", name: "Xbox Game Pass Ultimate 3 เดือน", category: "Game Pass", price: 1099, stock: 6, tag: "3 MONTHS", image: "assets/xbox.svg" },
  { id: "steam-300", name: "Steam Wallet Code 300 บาท", category: "บัตรเติมเงิน", price: 300, stock: 11, tag: "TOP UP", image: "assets/steam.svg" },
  { id: "ps-store-500", name: "PlayStation Store Card 500 บาท", category: "บัตรเติมเงิน", price: 500, stock: 9, tag: "GIFT CARD", image: "assets/playstation.svg" },
  { id: "eshop-500", name: "Nintendo eShop Card 500 บาท", category: "บัตรเติมเงิน", price: 500, stock: 8, tag: "GIFT CARD", image: "assets/nintendo.svg" },
  { id: "xbox-gift-500", name: "Xbox Gift Card 500 บาท", category: "บัตรเติมเงิน", price: 500, stock: 10, tag: "GIFT CARD", image: "assets/xbox.svg" },
  { id: "ps-essential-12m", name: "PlayStation Plus Essential 12 เดือน", category: "Membership", price: 1799, stock: 4, tag: "12 MONTHS", image: "assets/playstation.svg" },
  { id: "ea-play-1m", name: "EA Play 1 เดือน", category: "Membership", price: 129, stock: 7, tag: "MEMBERSHIP", image: "https://cdn.simpleicons.org/ea/000000" },
  { id: "roblox-credit-800", name: "Roblox Gift Card 800 บาท", category: "บัตรเติมเงิน", price: 800, stock: 5, tag: "GIFT CARD", image: "https://cdn.simpleicons.org/roblox/000000" }
];

const readStorage = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    console.error(`อ่านข้อมูล ${key} ไม่สำเร็จ`, error);
    return fallback;
  }
};

let products = readStorage("checkpoint-products", [...seedProducts]);
try {
  const catalogVersion = localStorage.getItem("checkpoint-catalog-version");
  if (catalogVersion !== "2" && catalogVersion !== "3" && catalogVersion !== "4") {
    const existingIds = new Set(products.map((product) => product.id));
    products.push(...additionalProducts.filter((product) => !existingIds.has(product.id)));
  }

  // Replace only missing or legacy CDN paths. Preserve custom admin edits.
  products.forEach((product) => {
    if (!product.image || /cdn\.simpleicons\.org\/steam/i.test(product.image)) product.image = "assets/steam.svg";
    if (/cdn\.simpleicons\.org\/playstation/i.test(product.image)) product.image = "assets/playstation.svg";
  });

  const seedMap = new Map([...seedProducts, ...additionalProducts].map((product) => [product.id, product]));
  seedMap.forEach((seedProduct, id) => {
    if (!products.some((product) => product.id === id)) products.push({ ...seedProduct });
  });

  localStorage.setItem("checkpoint-products", JSON.stringify(products));
  localStorage.setItem("checkpoint-catalog-version", "4");
} catch (error) {
  console.error("เพิ่มสินค้าใหม่เข้าแคตตาล็อกไม่สำเร็จ", error);
}
let cart = readStorage("checkpoint-cart", []);
let orders = readStorage("checkpoint-orders", []);
let selectedCategory = "ทั้งหมด";
let searchTerm = "";
let adminOrderSearch = "";
let adminStatusFilter = "ทั้งหมด";
let adminCsrfToken = "";
let adminAuthMode = "login";
let adminAuthenticated = false;
let toastTimer;

const money = (amount) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB", maximumFractionDigits: 0 }).format(amount);
const save = () => {
  try {
    localStorage.setItem("checkpoint-products", JSON.stringify(products));
    localStorage.setItem("checkpoint-cart", JSON.stringify(cart));
    localStorage.setItem("checkpoint-orders", JSON.stringify(orders));
  } catch (error) {
    console.error("บันทึกข้อมูลไม่สำเร็จ", error);
    showToast("บันทึกข้อมูลไม่สำเร็จ พื้นที่จัดเก็บอาจเต็ม");
  }
};
const productById = (id) => products.find((product) => product.id === id);
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const isValidImageSource = (value) => /^https?:\/\/[^\s]+$/i.test(value) || /^\/?assets\/[a-z0-9._/-]+$/i.test(value);
const normalizeMapUrl = (value) => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withProtocol);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch (error) {
    console.error("ลิงก์แผนที่ไม่ถูกต้อง", error);
    return "";
  }
};
const formatShippingAddress = (order) => {
  const shipping = order.shipping;
  if (!shipping) return "";
  const parts = [shipping.address, `ต.${shipping.district}`, `อ.${shipping.area}`, `จ.${shipping.province}`, shipping.postcode].filter(Boolean);
  return parts.join(" ");
};

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function animateCart(button) {
  const cartButton = document.querySelector("#cart-trigger");
  const rect = cartButton.getBoundingClientRect();
  cartButton.classList.remove("is-bouncing");
  void cartButton.offsetWidth;
  cartButton.classList.add("is-bouncing");
  for (let index = 0; index < 8; index += 1) {
    const particle = document.createElement("span");
    const buttonRect = button.getBoundingClientRect();
    particle.className = "cart-particle";
    particle.style.left = `${buttonRect.left + buttonRect.width / 2}px`;
    particle.style.top = `${buttonRect.top + buttonRect.height / 2}px`;
    particle.style.setProperty("--particle-x", `${rect.left - buttonRect.left + (index - 4) * 7}px`);
    particle.style.setProperty("--particle-y", `${rect.top - buttonRect.top - 15 - (index % 3) * 12}px`);
    document.body.appendChild(particle);
    window.setTimeout(() => particle.remove(), 800);
  }
}

function showPurchaseSuccess(orderId) {
  const overlay = document.querySelector("#success-overlay");
  const confetti = document.querySelector("#confetti");
  const colors = ["#b7f259", "#ff755d", "#6f91c7", "#f0c95b", "#ffffff"];
  confetti.innerHTML = "";
  for (let index = 0; index < 48; index += 1) {
    const piece = document.createElement("i");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[index % colors.length];
    piece.style.animationDelay = `${Math.random() * .55}s`;
    piece.style.setProperty("--confetti-x", `${(Math.random() - .5) * 220}px`);
    confetti.appendChild(piece);
  }
  document.querySelector("#success-message").textContent = `เลขคำสั่งซื้อ ${orderId}`;
  overlay.classList.add("is-visible");
  overlay.setAttribute("aria-hidden", "false");
}

function closePurchaseSuccess() {
  const overlay = document.querySelector("#success-overlay");
  overlay.classList.remove("is-visible");
  overlay.setAttribute("aria-hidden", "true");
  setPage("orders");
}

function renderCategories() {
  const categories = ["ทั้งหมด", ...new Set(products.map((product) => product.category))];
  document.querySelector("#category-list").innerHTML = categories.map((category) => `
    <button class="category-button ${selectedCategory === category ? "is-selected" : ""}" data-category="${escapeHTML(category)}">${escapeHTML(category)}</button>
  `).join("");
}

function renderProducts() {
  const visibleProducts = products.filter((product) => {
    const matchesCategory = selectedCategory === "ทั้งหมด" || product.category === selectedCategory;
    const matchesSearch = `${product.name} ${product.category}`.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });
  document.querySelector("#product-grid").innerHTML = visibleProducts.map((product) => `
    <article class="product-card">
      <div class="product-art">
        <img src="${escapeHTML(product.image)}" alt="ภาพประกอบ ${escapeHTML(product.name)}" loading="eager" />
        <span class="product-tag">${escapeHTML(product.tag || product.category)}</span>
        <span class="product-stock">${product.stock > 0 ? `เหลือ ${product.stock} ชิ้น` : "สินค้าหมด"}</span>
      </div>
      <div class="product-info">
        <p class="product-category">${escapeHTML(product.category)}</p>
        <h3 class="product-title">${escapeHTML(product.name)}</h3>
        <div class="product-bottom"><span class="product-price">${money(product.price)}</span>
          <button class="add-button" data-add="${escapeHTML(product.id)}" ${product.stock <= 0 ? "disabled" : ""}>${product.stock > 0 ? "+ เพิ่มลงตะกร้า" : "หมดชั่วคราว"}</button>
        </div>
      </div>
    </article>
  `).join("");
  document.querySelector("#empty-products").classList.toggle("hidden", visibleProducts.length > 0);
}

function renderCart() {
  cart = cart.filter((item) => productById(item.id) && item.quantity > 0);
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + productById(item.id).price * item.quantity, 0);
  document.querySelector("#cart-count").textContent = itemCount;
  document.querySelector("#cart-total").textContent = money(total);
  document.querySelector("#checkout-total").textContent = money(total);
  document.querySelector("#checkout-button").disabled = cart.length === 0;
  document.querySelector("#cart-items").innerHTML = cart.length ? cart.map((item) => {
    const product = productById(item.id);
    return `<article class="cart-row">
      <img src="${escapeHTML(product.image)}" alt="" />
      <div><h3>${escapeHTML(product.name)}</h3><p>${money(product.price)} ต่อชิ้น</p>
        <div class="quantity-controls"><button data-quantity="${escapeHTML(item.id)}" data-change="-1" aria-label="ลดจำนวน">−</button><span>${item.quantity}</span><button data-quantity="${escapeHTML(item.id)}" data-change="1" aria-label="เพิ่มจำนวน" ${item.quantity >= product.stock ? "disabled" : ""}>+</button></div>
      </div><span class="cart-row-total">${money(product.price * item.quantity)}</span>
    </article>`;
  }).join("") : "<p class='cart-empty'>ยังไม่มีสินค้าในตะกร้า<br />ลองเลือกไอเทมที่ถูกใจดูก่อน</p>";
  save();
}

function renderOrders() {
  const target = document.querySelector("#orders-list");
  if (!orders.length) {
    target.innerHTML = "<div class='no-orders'>ยังไม่มีคำสั่งซื้อ<br />เมื่อสั่งซื้อแล้ว รายการจะแสดงที่นี่</div>";
    return;
  }
  target.innerHTML = [...orders].reverse().map((order) => `
    <article class="order-card">
      <div><p class="order-id">${escapeHTML(order.id)}</p><p class="order-meta">${escapeHTML(order.customer)} · ${escapeHTML(order.phone || "-")} · ${escapeHTML(order.email)}<br />${new Date(order.createdAt).toLocaleString("th-TH")}</p>
        ${order.shipping ? `<p class="order-address">จัดส่ง: ${escapeHTML(formatShippingAddress(order))}${order.shipping.mapUrl ? ` · <a href="${escapeHTML(order.shipping.mapUrl)}" target="_blank" rel="noopener noreferrer">เปิดแผนที่</a>` : ""}</p>` : ""}
        <p class="order-items-text">${order.items.map((item) => `${escapeHTML(item.name)} × ${item.quantity}`).join(" · ")}</p></div>
      <div class="order-side"><strong class="order-total">${money(order.total)}</strong><span class="status-pill">${escapeHTML(order.status)}</span></div>
    </article>
  `).join("");
}

function renderAdmin() {
  const revenue = orders.filter((order) => order.status !== "ยกเลิก").reduce((sum, order) => sum + order.total, 0);
  const unitsLeft = products.reduce((sum, product) => sum + product.stock, 0);
  document.querySelector("#admin-stats").innerHTML = `
    <div class="stat-card"><span>คำสั่งซื้อทั้งหมด</span><strong>${orders.length}</strong></div>
    <div class="stat-card"><span>ยอดคำสั่งซื้อในเดโม</span><strong>${money(revenue)}</strong></div>
    <div class="stat-card"><span>สินค้าคงเหลือรวม</span><strong>${unitsLeft} <small>ชิ้น</small></strong></div>
  `;
  document.querySelector("#inventory-body").innerHTML = products.map((product) => `
    <tr><td><div class="inventory-product"><img class="inventory-thumb" src="${escapeHTML(product.image)}" alt="" />${escapeHTML(product.name)}</div></td>
      <td>${escapeHTML(product.category)}</td><td>${money(product.price)}</td>
      <td><span class="stock-control"><button data-stock="${escapeHTML(product.id)}" data-delta="-1" aria-label="ลดสต็อก" ${product.stock <= 0 ? "disabled" : ""}>−</button><b>${product.stock}</b><button data-stock="${escapeHTML(product.id)}" data-delta="1" aria-label="เพิ่มสต็อก">+</button></span></td>
      <td class="${product.stock <= 3 ? "stock-low" : ""}">${product.stock > 0 ? (product.stock <= 3 ? "ใกล้หมด" : "พร้อมขาย") : "หมด"}</td>
      <td class="inventory-actions"><button data-edit-product="${escapeHTML(product.id)}">แก้ไข</button><button data-delete-product="${escapeHTML(product.id)}">ลบ</button></td>
    </tr>
  `).join("");
  renderAdminOrders();
}

function renderAdminOrders() {
  const normalizedSearch = adminOrderSearch.toLowerCase();
  const filteredOrders = [...orders].reverse().filter((order) => {
    const matchesStatus = adminStatusFilter === "ทั้งหมด" || order.status === adminStatusFilter;
    const matchesSearch = `${order.id} ${order.customer} ${order.email} ${order.phone || ""} ${formatShippingAddress(order)} ${order.shipping?.province || ""}`.toLowerCase().includes(normalizedSearch);
    return matchesStatus && matchesSearch;
  });
  document.querySelector("#admin-orders").innerHTML = filteredOrders.length ? filteredOrders.map((order) => `
    <div class="admin-order-row"><div><strong>${escapeHTML(order.id)}</strong><small>${escapeHTML(order.customer)} · ${escapeHTML(order.phone || "-")} · ${money(order.total)}</small></div>
      <div><strong>${escapeHTML(order.items.map((item) => item.name).join(", "))}</strong><small>${new Date(order.createdAt).toLocaleDateString("th-TH")}</small>${order.shipping ? `<p class="admin-order-address">${escapeHTML(formatShippingAddress(order))}${order.shipping.mapUrl ? ` · <a href="${escapeHTML(order.shipping.mapUrl)}" target="_blank" rel="noopener noreferrer">แผนที่</a>` : ""}</p>` : ""}</div>
      <select data-status="${escapeHTML(order.id)}" aria-label="สถานะคำสั่งซื้อ ${escapeHTML(order.id)}">${["รอตรวจสอบ", "กำลังจัดส่ง", "สำเร็จ", "ยกเลิก"].map((status) => `<option ${order.status === status ? "selected" : ""}>${status}</option>`).join("")}</select>
    </div>
  `).join("") : `<p class='empty-admin'>${orders.length ? "ไม่พบคำสั่งซื้อที่ตรงกับตัวกรอง" : "ยังไม่มีคำสั่งซื้อ"}</p>`;
}

function renderAll() {
  renderCategories();
  renderProducts();
  renderCart();
  renderOrders();
  if (adminAuthenticated) renderAdmin();
  else clearAdminView();
}

function clearAdminView() {
  document.querySelector("#admin-stats").replaceChildren();
  document.querySelector("#inventory-body").replaceChildren();
  document.querySelector("#admin-orders").replaceChildren();
}

function setPage(pageName) {
  document.querySelectorAll(".page").forEach((page) => page.classList.toggle("is-visible", page.id === `${pageName}-page`));
  document.querySelectorAll(".nav-link").forEach((link) => link.classList.toggle("is-active", link.dataset.pageLink === pageName));
  if (pageName === "admin") document.querySelector(".admin-link").classList.add("is-active");
  else document.querySelector(".admin-link").classList.remove("is-active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function openAdminPanel() {
  try {
    const response = await fetch("api.php?action=status", { credentials: "same-origin" });
    const status = await response.json();
    if (!response.ok) throw new Error(status.error || "เชื่อมต่อระบบล็อกอินไม่สำเร็จ");
    adminCsrfToken = status.csrfToken;
    adminAuthenticated = status.authenticated;
    if (status.authenticated) {
      document.querySelector("#admin-username").textContent = status.username;
      renderAdmin();
      setPage("admin");
      return;
    }

    adminAuthMode = status.setupRequired ? "setup" : "login";
    clearAdminView();
    document.querySelector("#admin-auth-title").innerHTML = adminAuthMode === "setup" ? "สร้างบัญชีผู้ดูแล<span>.</span>" : "เข้าสู่ระบบ<span>.</span>";
    document.querySelector("#admin-auth-description").textContent = adminAuthMode === "setup"
      ? "ตั้งชื่อผู้ใช้และรหัสผ่านครั้งแรก (อย่างน้อย 10 ตัวอักษร)"
      : "ลงชื่อเข้าใช้เพื่อจัดการสินค้าและคำสั่งซื้อ";
    document.querySelector("#admin-auth-submit").innerHTML = adminAuthMode === "setup" ? "สร้างบัญชีและเข้าสู่ระบบ <span>→</span>" : "เข้าสู่ระบบ <span>→</span>";
    document.querySelector("#admin-auth-error").classList.add("hidden");
    const authForm = document.querySelector("#admin-auth-form");
    if (adminAuthMode === "setup") authForm.elements.username.value = "";
    authForm.elements.password.value = "";
    authForm.elements.password.autocomplete = adminAuthMode === "setup" ? "new-password" : "current-password";
    document.querySelector("#admin-login-dialog").showModal();
  } catch (error) {
    console.error("เปิดระบบแอดมินไม่สำเร็จ", error);
    showToast("ระบบล็อกอินต้องเปิดผ่าน PHP server (ดูคำสั่งใน README)");
  }
}

function openCart() {
  document.querySelector("#cart-drawer").classList.add("is-open");
  document.querySelector("#cart-drawer").setAttribute("aria-hidden", "false");
  document.querySelector("#overlay").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeCart() {
  document.querySelector("#cart-drawer").classList.remove("is-open");
  document.querySelector("#cart-drawer").setAttribute("aria-hidden", "true");
  document.querySelector("#overlay").classList.add("hidden");
  document.body.style.overflow = "";
}

document.addEventListener("click", (event) => {
  const pageLink = event.target.closest("[data-page-link]");
  if (pageLink) {
    event.preventDefault();
    if (pageLink.dataset.pageLink === "admin") {
      openAdminPanel();
      return;
    }
    setPage(pageLink.dataset.pageLink);
  }

  const categoryButton = event.target.closest("[data-category]");
  if (categoryButton) {
    selectedCategory = categoryButton.dataset.category;
    renderCategories();
    renderProducts();
  }

  const addButton = event.target.closest("[data-add]");
  if (addButton) {
    const product = productById(addButton.dataset.add);
    const currentItem = cart.find((item) => item.id === product.id);
    if (!product || product.stock <= 0) return;
    if (currentItem && currentItem.quantity >= product.stock) return showToast("จำนวนสินค้าในตะกร้าเกินสต็อกที่มี");
    currentItem ? currentItem.quantity += 1 : cart.push({ id: product.id, quantity: 1 });
    renderCart();
    animateCart(addButton);
    showToast("เพิ่มสินค้าในตะกร้าแล้ว");
  }

  const quantityButton = event.target.closest("[data-quantity]");
  if (quantityButton) {
    const item = cart.find((entry) => entry.id === quantityButton.dataset.quantity);
    const product = productById(quantityButton.dataset.quantity);
    if (!item || !product) return;
    item.quantity += Number(quantityButton.dataset.change);
    if (item.quantity <= 0) cart = cart.filter((entry) => entry.id !== item.id);
    else if (item.quantity > product.stock) item.quantity = product.stock;
    renderCart();
  }

  const stockButton = event.target.closest("[data-stock]");
  if (stockButton) {
    const product = productById(stockButton.dataset.stock);
    product.stock = Math.max(0, product.stock + Number(stockButton.dataset.delta));
    save();
    renderProducts();
    renderCart();
    renderAdmin();
  }

  const editButton = event.target.closest("[data-edit-product]");
  if (editButton) {
    const product = productById(editButton.dataset.editProduct);
    if (!product) return;
    const form = document.querySelector("#product-form");
    form.elements.id.value = product.id;
    form.elements.name.value = product.name;
    form.elements.category.value = product.category;
    form.elements.price.value = product.price;
    form.elements.stock.value = product.stock;
    form.elements.image.value = product.image;
    document.querySelector("#product-dialog").showModal();
  }

  const deleteButton = event.target.closest("[data-delete-product]");
  if (deleteButton) {
    const product = productById(deleteButton.dataset.deleteProduct);
    if (!product || !window.confirm(`ยืนยันลบสินค้า “${product.name}” หรือไม่?`)) return;
    products = products.filter((item) => item.id !== product.id);
    cart = cart.filter((item) => item.id !== product.id);
    save();
    renderAll();
    showToast("ลบสินค้าออกจากร้านแล้ว");
  }
});

document.querySelector("#search-input").addEventListener("input", (event) => {
  searchTerm = event.target.value.trim();
  renderProducts();
});

document.querySelector("#cart-trigger").addEventListener("click", openCart);
document.querySelector("#close-cart").addEventListener("click", closeCart);
document.querySelector("#overlay").addEventListener("click", closeCart);
document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeCart(); });

document.querySelector("#checkout-button").addEventListener("click", () => {
  if (!cart.length) return;
  document.querySelector("#checkout-dialog").showModal();
});
document.querySelector("#close-checkout").addEventListener("click", () => document.querySelector("#checkout-dialog").close());
document.querySelector("#use-current-location").addEventListener("click", () => {
  const status = document.querySelector("#location-status");
  if (!navigator.geolocation) {
    status.textContent = "เบราว์เซอร์นี้ไม่รองรับตำแหน่งปัจจุบัน กรุณาวางลิงก์แผนที่แทน";
    return;
  }
  status.textContent = "กำลังขอตำแหน่งปัจจุบัน...";
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const latitude = position.coords.latitude.toFixed(7);
      const longitude = position.coords.longitude.toFixed(7);
      document.querySelector("#checkout-form [name='mapUrl']").value = `https://www.google.com/maps?q=${latitude},${longitude}`;
      status.textContent = "บันทึกพิกัดตำแหน่งปัจจุบันแล้ว";
    },
    (error) => {
      console.error("ไม่สามารถขอตำแหน่งปัจจุบันได้", error);
      status.textContent = "เข้าถึงตำแหน่งไม่ได้ กรุณาอนุญาตหรือวางลิงก์แผนที่";
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  );
});
document.querySelector("#checkout-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!cart.length) return;
  const formData = new FormData(event.currentTarget);
  const phone = String(formData.get("phone")).trim();
  const address = String(formData.get("address")).trim();
  const district = String(formData.get("district")).trim();
  const area = String(formData.get("area")).trim();
  const province = String(formData.get("province")).trim();
  const postcode = String(formData.get("postcode")).trim();
  const mapUrl = normalizeMapUrl(String(formData.get("mapUrl")).trim());
  if (!/^\d{9,10}$/.test(phone.replace(/[^0-9]/g, "")) || !/^\d{5}$/.test(postcode) || (String(formData.get("mapUrl")).trim() && !mapUrl)) {
    showToast("กรุณาตรวจสอบเบอร์โทร 9-10 หลัก รหัสไปรษณีย์ 5 หลัก หรือลิงก์แผนที่");
    return;
  }
  for (const item of cart) {
    const product = productById(item.id);
    if (!product || item.quantity > product.stock) {
      document.querySelector("#checkout-dialog").close();
      showToast("สต็อกสินค้าเปลี่ยนแล้ว กรุณาตรวจสอบตะกร้าอีกครั้ง");
      renderAll();
      return;
    }
  }
  const orderItems = cart.map((item) => {
    const product = productById(item.id);
    product.stock -= item.quantity;
    return { id: product.id, name: product.name, price: product.price, quantity: item.quantity };
  });
  orders.push({
    id: `ES-${Date.now().toString().slice(-7)}`,
    customer: String(formData.get("customer")).trim(),
    email: String(formData.get("email")).trim(),
    phone,
    shipping: { address, district, area, province, postcode, mapUrl },
    items: orderItems,
    total: orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    status: "รอตรวจสอบ",
    createdAt: new Date().toISOString()
  });
  cart = [];
  save();
  document.querySelector("#checkout-dialog").close();
  closeCart();
  renderAll();
  showToast("สร้างคำสั่งซื้อเดโมเรียบร้อยแล้ว");
  showPurchaseSuccess(orders[orders.length - 1].id);
});

document.querySelector("#add-product-toggle").addEventListener("click", () => {
  document.querySelector("#add-product-form").classList.toggle("hidden");
});
document.querySelector("#add-product-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const name = String(formData.get("name")).trim();
  const price = Number(formData.get("price"));
  const stock = Number(formData.get("stock"));
  const image = String(formData.get("image")).trim();
  if (!name || !Number.isFinite(price) || price < 1 || !Number.isInteger(stock) || stock < 0 || !isValidImageSource(image)) {
    showToast("ตรวจสอบชื่อ ราคา สต็อก และ URL รูป (รองรับ https:// หรือ assets/)");
    return;
  }
  if (image.startsWith("assets/") && !["xbox.svg", "steam.svg", "playstation.svg", "nintendo.svg", "ea.svg", "roblox.svg"].includes(image.split("/").pop())) {
    showToast("ไม่พบไฟล์รูปนี้ใน assets/ กรุณาใส่ URL รูปแทน");
    return;
  }
  products.push({
    id: `custom-${Date.now()}`,
    name,
    category: String(formData.get("category")),
    price,
    stock,
    tag: "NEW ARRIVAL",
    image
  });
  save();
  event.currentTarget.reset();
  event.currentTarget.classList.add("hidden");
  renderAll();
  showToast("เพิ่มสินค้าเรียบร้อยแล้ว");
});

document.querySelector("#close-product-dialog").addEventListener("click", () => document.querySelector("#product-dialog").close());
document.querySelector("#product-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const product = productById(String(formData.get("id")));
  const name = String(formData.get("name")).trim();
  const price = Number(formData.get("price"));
  const stock = Number(formData.get("stock"));
  const image = String(formData.get("image")).trim();
  if (!product || !name || !Number.isFinite(price) || price < 1 || !Number.isInteger(stock) || stock < 0 || !isValidImageSource(image)) {
    showToast("ตรวจสอบชื่อ ราคา สต็อก และ URL รูป (รองรับ https:// หรือ assets/)");
    return;
  }
  Object.assign(product, { name, category: String(formData.get("category")), price, stock, image });
  save();
  document.querySelector("#product-dialog").close();
  renderAll();
  showToast("บันทึกการแก้ไขสินค้าแล้ว");
});

document.querySelector("#admin-order-search").addEventListener("input", (event) => {
  adminOrderSearch = event.target.value.trim();
  renderAdminOrders();
});
document.querySelector("#admin-order-status-filter").addEventListener("change", (event) => {
  adminStatusFilter = event.target.value;
  renderAdminOrders();
});

document.querySelector("#success-close").addEventListener("click", closePurchaseSuccess);
document.querySelector("#success-overlay").addEventListener("click", (event) => {
  if (event.target === event.currentTarget) closePurchaseSuccess();
});

document.querySelector("#admin-orders").addEventListener("change", (event) => {
  if (!event.target.matches("[data-status]")) return;
  const order = orders.find((entry) => entry.id === event.target.dataset.status);
  if (!order) return;
  order.status = event.target.value;
  save();
  renderOrders();
  renderAdminOrders();
  showToast("อัปเดตสถานะคำสั่งซื้อแล้ว");
});

document.querySelector("#close-admin-auth").addEventListener("click", () => document.querySelector("#admin-login-dialog").close());
document.querySelector("#admin-auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const errorMessage = document.querySelector("#admin-auth-error");
  const submitButton = document.querySelector("#admin-auth-submit");
  submitButton.disabled = true;
  errorMessage.classList.add("hidden");
  try {
    const response = await fetch(`api.php?action=${adminAuthMode}`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": adminCsrfToken },
      body: JSON.stringify({ username: formData.get("username"), password: formData.get("password") })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "เข้าสู่ระบบไม่สำเร็จ");
    adminCsrfToken = result.csrfToken;
    adminAuthenticated = true;
    document.querySelector("#admin-username").textContent = result.username;
    document.querySelector("#admin-login-dialog").close();
    renderAdmin();
    setPage("admin");
  } catch (error) {
    errorMessage.textContent = error.message || "เชื่อมต่อระบบล็อกอินไม่สำเร็จ";
    errorMessage.classList.remove("hidden");
  } finally {
    submitButton.disabled = false;
  }
});

document.querySelector("#admin-logout").addEventListener("click", async () => {
  try {
    const response = await fetch("api.php?action=logout", {
      method: "POST",
      credentials: "same-origin",
      headers: { "X-CSRF-Token": adminCsrfToken }
    });
    if (!response.ok) throw new Error("ออกจากระบบไม่สำเร็จ");
    adminCsrfToken = "";
    adminAuthenticated = false;
    clearAdminView();
    setPage("store");
    showToast("ออกจากระบบผู้ดูแลแล้ว");
  } catch (error) {
    showToast(error.message || "ออกจากระบบไม่สำเร็จ");
  }
});

renderAll();