use strict";

/* BREW HAVEN - ONLINE COFFEE SHOP */

const KEYS = {
  users: "brewHaven.users",
  products: "brewHaven.products",
  orders: "brewHaven.orders",
  session: "brewHaven.session"
};

const DEFAULT_PRODUCTS = [
  {id:"p1",name:"Classic Americano",price:95,category:"Coffee",emoji:"☕"},
  {id:"p2",name:"Spanish Latte",price:135,category:"Coffee",emoji:"🥛"},
  {id:"p3",name:"Caramel Macchiato",price:145,category:"Coffee",emoji:"🧋"},
  {id:"p4",name:"Cafe Mocha",price:140,category:"Coffee",emoji:"🍫"},
  {id:"p5",name:"Matcha Latte",price:145,category:"Non-Coffee",emoji:"🍵"},
  {id:"p6",name:"Strawberry Milk",price:120,category:"Non-Coffee",emoji:"🍓"},
  {id:"p7",name:"Butter Croissant",price:85,category:"Pastries",emoji:"🥐"},
  {id:"p8",name:"Chocolate Muffin",price:75,category:"Pastries",emoji:"🧁"}
];

const $ = id => document.getElementById(id);

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

let users = read(KEYS.users, []);
let products = read(KEYS.products, null) || DEFAULT_PRODUCTS;
let orders = read(KEYS.orders, []);
let currentUser = read(KEYS.session, null);

let cart = [];
let activeCategory = "All";

function saveAll() {
  write(KEYS.users, users);
  write(KEYS.products, products);
  write(KEYS.orders, orders);
}

function money(value) {
  return "₱" + Number(value).toFixed(2);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  }[c]));
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");

  setTimeout(() => {
    el.classList.remove("show");
  }, 2400);
}

/* CREATE ADMIN ACCOUNT */

function seedAdmin() {
    let admin = users.find(u => u.role === "admin");

    if (admin) {
        admin.email = "admin@gmail.com";
        admin.password = "admin2026";
    } else {
        users.push({
            id: "admin",
            name: "Brew Haven Admin",
            email: "admin@gmail.com",
            password: "admin2026",
            role: "admin"
        });
    }

    saveAll();
}

/* LOGIN AND REGISTER */

function showAuth(tab = "login") {
  $("authView").classList.remove("hidden");

  document.querySelectorAll(".page").forEach(el => {
    el.classList.add("hidden");
  });

  $("mainNav").classList.add("hidden");
  $("cartButton").classList.add("hidden");
  $("logoutButton").classList.add("hidden");

  $("userGreeting").textContent = "";

  switchAuth(tab);
}

function switchAuth(tab) {
  document.querySelectorAll(".auth-tab").forEach(button => {
    button.classList.toggle("active", button.dataset.auth === tab);
  });

  $("loginForm").classList.toggle("hidden", tab !== "login");
  $("registerForm").classList.toggle("hidden", tab !== "register");

  $("authMessage").textContent = "";
}

function updateHeader() {
  const logged = !!currentUser;

  $("authView").classList.toggle("hidden", logged);
  $("mainNav").classList.toggle("hidden", !logged);

  $("cartButton").classList.toggle(
    "hidden",
    !logged || currentUser.role === "admin"
  );

  $("logoutButton").classList.toggle("hidden", !logged);

  $("userGreeting").textContent = logged
    ? Hi, ${currentUser.name.split(" ")[0]}
    : "";

  document.querySelectorAll(".admin-only").forEach(el => {
    el.classList.toggle(
      "hidden",
      !logged || currentUser.role !== "admin"
    );
  });
}

function login(email, password) {
  const user = users.find(u =>
    u.email.toLowerCase() === email.toLowerCase() &&
    u.password === password
  );

  if (!user) {
    $("authMessage").textContent =
      "Incorrect email or password.";
    return;
  }

  currentUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };

  write(KEYS.session, currentUser);

  updateHeader();

  navigate(user.role === "admin" ? "admin" : "shop");
}

function register(event) {
  event.preventDefault();

  const name = $("registerName").value.trim();
  const email = $("registerEmail").value.trim();
  const password = $("registerPassword").value;

  if (users.some(u =>
    u.email.toLowerCase() === email.toLowerCase()
  )) {
    $("authMessage").textContent =
      "That email is already registered.";
    return;
  }

  const user = {
    id: "u" + Date.now(),
    name,
    email,
    password,
    role: "customer"
  };

  users.push(user);
  saveAll();

  $("registerForm").reset();

  toast("Account created successfully!");

  switchAuth("login");
  $("loginEmail").value = email;
}

/* PAGE NAVIGATION */

function navigate(view) {
  if (!currentUser) {
    showAuth();
    return;
  }

  if (view === "admin" && currentUser.role !== "admin") {
    toast("Admin access only.");
    return;
  }

  $("authView").classList.add("hidden");

  document.querySelectorAll(".page").forEach(el => {
    el.classList.add("hidden");
  });

  const target = $(view + "View");

  if (target) {
    target.classList.remove("hidden");
  }

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.view === view
    );
  });

  if (view === "shop") renderProducts();
  if (view === "myOrders") renderCustomerOrders();
  if (view === "account") renderAccount();
  if (view === "admin") renderAdmin();

  window.scrollTo({top:0, behavior:"smooth"});
}

/* PRODUCTS */

function renderProducts() {
  const categories = [
    "All",
    ...new Set(products.map(p => p.category))
  ];

  $("categoryFilters").innerHTML = categories.map(c => `
    <button class="filter-btn ${
      activeCategory === c ? "active" : ""
    }" data-category="${escapeHTML(c)}">
      ${escapeHTML(c)}
    </button>
  `).join("");

  const query = $("searchInput").value.trim().toLowerCase();

  const list = products.filter(p =>
    (activeCategory === "All" ||
      p.category === activeCategory) &&
    p.name.toLowerCase().includes(query)
  );

  $("productGrid").innerHTML = list.length
    ? list.map(p => `
      <article class="product-card">
        <div class="product-art">
          ${escapeHTML(p.emoji || "☕")}
        </div>

        <div class="product-info">
          <small>${escapeHTML(p.category)}</small>

          <h3>${escapeHTML(p.name)}</h3>

          <div class="product-bottom">
            <span class="price">${money(p.price)}</span>

            <button class="add-btn"
              data-add="${p.id}">
              +
            </button>
          </div>
        </div>
      </article>
    `).join("")
    : <p class="muted">No products found.</p>;
}

/* SHOPPING CART */

function addToCart(id) {
  const product = products.find(p => p.id === id);

  if (!product) return;

  const existing = cart.find(item => item.id === id);

  if (existing) {
    existing.qty++;
  } else {
    cart.push({...product, qty:1});
  }

  updateCart();
  toast(product.name + " added to cart.");
}

function changeQty(id, delta) {
  const item = cart.find(x => x.id === id);

  if (!item) return;

  item.qty += delta;

  if (item.qty <= 0) {
    cart = cart.filter(x => x.id !== id);
  }

  updateCart();
}

function updateCart() {
  $("cartCount").textContent = cart.reduce(
    (sum, item) => sum + item.qty, 0
  );

  $("cartItems").innerHTML = cart.length
    ? cart.map(item => `
      <div class="cart-row">

        <span class="cart-emoji">
          ${escapeHTML(item.emoji)}
        </span>

        <div class="cart-row-info">
          <strong>${escapeHTML(item.name)}</strong>
          <small>${money(item.price)} each</small>
        </div>

        <div class="qty-controls">
          <button data-qty="${item.id}" data-delta="-1">−</button>
          <b>${item.qty}</b>
          <button data-qty="${item.id}" data-delta="1">+</button>
        </div>

      </div>
    `).join("")
    : <p class="muted">Your cart is empty.</p>;

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.qty, 0
  );

  $("cartTotal").textContent = money(total);
}

/* CHECKOUT */

function checkout(event) {
  event.preventDefault();

  if (!cart.length) {
    toast("Your cart is empty.");
    return;
  }

  const type = $("orderType").value;
  const address = $("deliveryAddress").value.trim();

  if (type === "Delivery" && !address) {
    toast("Please enter your delivery address.");
    $("deliveryAddress").focus();
    return;
  }

  const items = cart.map(item => ({
    id: item.id,
    name: item.name,
    price: item.price,
    qty: item.qty,
    emoji: item.emoji
  }));

  const total = items.reduce(
    (sum, item) => sum + item.price * item.qty, 0
  );

  const newOrder = {
    id: "order" + Date.now(),
    customerId: currentUser.id,
    customerName: currentUser.name,
    items,
    total,
    type,
    address: type === "Delivery" ? address : "",
    status: "Pending",
    createdAt: Date.now()
  };

  orders.push(newOrder);
  saveAll();

  cart = [];
  updateCart();

  $("checkoutForm").reset();
  $("addressLabel").classList.add("hidden");
  $("cartDrawer").classList.add("hidden");

  toast("Order placed successfully!");

  navigate("myOrders");
}

/* CUSTOMER ORDER HISTORY */

function renderCustomerOrders() {
  const mine = orders
    .filter(o => o.customerId === currentUser.id)
    .sort((a,b) => b.createdAt - a.createdAt);

  $("customerOrders").innerHTML = mine.length
    ? mine.map(order => orderCard(order, false)).join("")
    : `
      <div class="order-card">
        <p>You haven't placed an order yet.</p>
        <button class="btn btn-primary" data-go-shop>
          Browse Menu
        </button>
      </div>
    `;
}

function orderCard(order, admin) {
  const statusClass = order.status.toLowerCase();

  return `
    <article class="order-card">

      <div class="order-top">
        <div>
          <h3>Order #${order.id.slice(-6)}</h3>

          <div class="order-meta">
            ${escapeHTML(order.customerName)}
            · ${new Date(order.createdAt).toLocaleString()}
            · ${escapeHTML(order.type)}
          </div>
        </div>

        <span class="status ${statusClass}">
          ${escapeHTML(order.status)}
        </span>
      </div>

      <div class="order-items">
        ${order.items.map(item =>
          ${escapeHTML(item.name)} × ${item.qty}
        ).join(" · ")}

        ${order.address
          ? <br>Delivery: ${escapeHTML(order.address)}
          : ""}
      </div>

      <div class="order-top">
        <b>${money(order.total)}</b>

        ${admin ? `
          <div class="order-controls">
            <select data-status="${order.id}">
              ${["Pending","Preparing","Ready","Completed","Cancelled"]
                .map(status => `
                  <option ${order.status === status ? "selected" : ""}>
                    ${status}
                  </option>
                `).join("")}
            </select>
          </div>
        ` : ""}
      </div>

    </article>
  `;
}

/* CUSTOMER ACCOUNT */

function renderAccount() {
  $("accountName").textContent = currentUser.name;
  $("accountEmail").textContent = currentUser.email;

  $("accountAvatar").textContent =
    currentUser.name.trim().charAt(0).toUpperCase();
}

/* ADMIN DASHBOARD */

function renderAdmin() {
  $("statOrders").textContent = orders.length;

  $("statCustomers").textContent =
    users.filter(u => u.role === "customer").length;

  $("statProducts").textContent = products.length;

  const sales = orders
    .filter(o => o.status === "Completed")
    .reduce((sum,o) => sum + o.total, 0);

  $("statSales").textContent = money(sales);

  $("adminProducts").innerHTML = products.map(product => `
    <div class="admin-product">

      <div>
        <b>
          ${escapeHTML(product.emoji)}
          ${escapeHTML(product.name)}
        </b>

        <small>
          ${escapeHTML(product.category)}
          · ${money(product.price)}
        </small>
      </div>

      <button class="delete-btn"
        data-delete-product="${product.id}">
        Delete
      </button>

    </div>
  `).join("");

  const sorted = [...orders].sort(
    (a,b) => b.createdAt - a.createdAt
  );

  $("adminOrders").innerHTML = sorted.length
    ? sorted.map(order => orderCard(order, true)).join("")
    : <p class="muted">No customer orders yet.</p>;
}

/* EVENT LISTENERS */

function bindEvents() {

  // Login and registration tabs
  document.querySelectorAll(".auth-tab").forEach(button => {
    button.addEventListener("click", () => {
      switchAuth(button.dataset.auth);
    });
  });

  $("loginForm").addEventListener("submit", event => {
    event.preventDefault();

    login(
      $("loginEmail").value.trim(),
      $("loginPassword").value
    );
  });

  $("registerForm").addEventListener("submit", register);

  // Navigation
  document.querySelectorAll("[data-view]").forEach(button => {
    button.addEventListener("click", () => {
      navigate(button.dataset.view);
    });
  });

  // Logout
  $("logoutButton").addEventListener("click", () => {
    currentUser = null;
    cart = [];

    localStorage.removeItem(KEYS.session);

    updateHeader();
    showAuth();

    toast("You have logged out.");
  });

  // Cart
  $("cartButton").addEventListener("click", () => {
    $("cartDrawer").classList.remove("hidden");
    updateCart();
  });

  $("closeCart").addEventListener("click", () => {
    $("cartDrawer").classList.add("hidden");
  });

  $("cartDrawer").addEventListener("click", event => {
    if (event.target === $("cartDrawer")) {
      $("cartDrawer").classList.add("hidden");
    }
  });

  // Add product to cart
  $("productGrid").addEventListener("click", event => {
    const button = event.target.closest("[data-add]");

    if (button) {
      addToCart(button.dataset.add);
    }
  });

  // Category filters
  $("categoryFilters").addEventListener("click", event => {
    const button = event.target.closest("[data-category]");

    if (button) {
      activeCategory = button.dataset.category;
      renderProducts();
    }
  });

  // Search products
  $("searchInput").addEventListener("input", renderProducts);

  // Quantity buttons
  $("cartItems").addEventListener("click", event => {
    const button = event.target.closest("[data-qty]");

    if (button) {
      changeQty(
        button.dataset.qty,
        Number(button.dataset.delta)
      );
    }
  });

  // Delivery address
  $("orderType").addEventListener("change", () => {
    $("addressLabel").classList.toggle(
      "hidden",
      $("orderType").value !== "Delivery"
    );
  });

  // Checkout
  $("checkoutForm").addEventListener("submit", checkout);

  // Browse menu from empty order history
  $("customerOrders").addEventListener("click", event => {
    if (event.target.closest("[data-go-shop]")) {
      navigate("shop");
    }
  });

  // Add product from admin
  $("productForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("productName").value.trim();
    const price = Number($("productPrice").value);
    const category = $("productCategory").value;
    const emoji = $("productEmoji").value.trim() || "☕";

    if (!name || price <= 0) return;

    products.push({
      id: "p" + Date.now(),
      name,
      price,
      category,
      emoji
    });

    saveAll();
    $("productForm").reset();

    renderAdmin();
    toast("Product added.");
  });

  // Delete product
  $("adminProducts").addEventListener("click", event => {
    const button = event.target.closest("[data-delete-product]");

    if (!button) return;

    products = products.filter(
      p => p.id !== button.dataset.deleteProduct
    );

    cart = cart.filter(
      p => p.id !== button.dataset.deleteProduct
    );

    saveAll();
    renderAdmin();
    updateCart();

    toast("Product deleted.");
  });

  // Update order status
  $("adminOrders").addEventListener("change", event => {
    const select = event.target.closest("[data-status]");

    if (!select) return;

    const order = orders.find(
      o => o.id === select.dataset.status
    );

    if (order) {
      order.status = select.value;

      saveAll();
      renderAdmin();

      toast("Order status updated.");
    }
  });

  // Refresh admin
  $("refreshAdmin").addEventListener("click", renderAdmin);
}

/* INITIALIZE WEBSITE */

seedAdmin();
bindEvents();
updateHeader();
updateCart();

if (currentUser) {

  const found = users.find(u => u.id === currentUser.id);

  if (found) {

    currentUser = {
      id: found.id,
      name: found.name,
      email: found.email,
      role: found.role
    };

    write(KEYS.session, currentUser);

    updateHeader();

    navigate(
      currentUser.role === "admin" ? "admin" : "shop"
    );

  } else {

    currentUser = null;
    localStorage.removeItem(KEYS.session);
    showAuth();

  }

} else {

  showAuth();

}
