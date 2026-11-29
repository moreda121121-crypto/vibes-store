import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile, sendPasswordResetEmail, sendEmailVerification } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, addDoc, doc, setDoc, getDoc, updateDoc, query, where, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const app = initializeApp({
  apiKey: "AIzaSyA2QjFuxXXYXo4mTkl1yBvkogh1naaeUTQ",
  authDomain: "vibes-store-mreda.firebaseapp.com",
  projectId: "vibes-store-mreda",
  storageBucket: "vibes-store-mreda.firebasestorage.app",
  messagingSenderId: "600068725589",
  appId: "1:600068725589:web:ca3b8674a9f6235c5caddc"
});
const auth = getAuth(app);
const db = getFirestore(app);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---- Config ---- */
const INSTAPAY = "mohamedreda2682023@instapay";
const INSTAPAY_ENABLED = true; // also needs instapayEnabled() true in firestore.rules
const ICON_IP = '<span class="ip-logo"><img class="pm-ico" src="/img/instapay-logo.png" alt="InstaPay" width="130" height="37" loading="lazy"></span>', ICON_CASH = '<svg class="pm-ico" viewBox="0 0 40 28" width="40" height="28" role="img" aria-label="Cash"><rect x="1" y="3" width="38" height="22" rx="4" fill="#2E9E5B"/><circle cx="20" cy="14" r="6" fill="none" stroke="#fff" stroke-width="2"/><circle cx="7" cy="14" r="2" fill="#fff"/><circle cx="33" cy="14" r="2" fill="#fff"/></svg>';
const SHIP_FLAT = 80, SHIP_FREE_OVER = 2000;
const money = n => "EGP " + Math.round(n).toLocaleString("en-US");

/* ---- Catalog ---- */
const CATS = [["all", "Shop All"], ["hoodies", "Hoodies"], ["tshirts", "T-Shirts"], ["bottoms", "Bottoms"], ["outerwear", "Outerwear"], ["accessories", "Accessories"]];
const SIZES = ["S", "M", "L", "XL", "XXL"];
const PRODUCTS = [
  { id: "signature-hoodie-black", cat: "hoodies", name: "Signature Heavyweight Hoodie", color: "Washed Black", price: 1190, was: 1490, tag: "Best seller", img: "hoodie-black", blurb: "Our flagship 450gsm heavyweight hoodie. Oversized fit, dropped shoulders, brushed inside, garment-washed for a lived-in feel.", fabric: "450gsm 100% cotton fleece. Garment washed. Made in Egypt." },
  { id: "essential-tee-bone", cat: "tshirts", name: "Essential Oversized Tee", color: "Bone", price: 590, was: 750, tag: "New in", img: "tee-bone", blurb: "The perfect boxy tee. Heavy 240gsm cotton, dropped shoulders, ribbed collar that keeps its shape wash after wash.", fabric: "240gsm 100% combed cotton. Made in Egypt." },
  { id: "palms-tee-sand", cat: "tshirts", name: "Palms Graphic Tee", color: "Sand", price: 640, was: null, tag: "New in", img: "tee-sand", blurb: "Oversized tee with our line-art palms print front and back. Summer in Egypt, all year round.", fabric: "240gsm 100% combed cotton. Water-based print. Made in Egypt." },
  { id: "everyday-sweatpants-charcoal", cat: "bottoms", name: "Everyday Sweatpants", color: "Charcoal", price: 890, was: 1090, tag: "Best seller", img: "pants-charcoal", blurb: "Relaxed tapered sweatpants with a drawstring waist and cuffed hems. Heavy fleece, deep pockets, zero sag.", fabric: "400gsm cotton fleece. Made in Egypt." },
  { id: "denim-jacket-indigo", cat: "outerwear", name: "Washed Denim Jacket", color: "Indigo", price: 1990, was: 2450, tag: "Limited", img: "jacket-denim", blurb: "Oversized trucker jacket in washed indigo denim. Broken-in from day one, built to outlive trends.", fabric: "14oz Egyptian cotton denim. Made in Egypt." },
  { id: "snapback-black", cat: "accessories", name: "VIBES Snapback Cap", color: "Jet Black", price: 450, was: 550, tag: null, img: "cap-black", blurb: "Structured 6-panel snapback with our wave embroidery. One size, adjustable.", fabric: "Cotton twill. Adjustable snap closure.", oneSize: true },
  { id: "crewneck-olive", cat: "hoodies", name: "Classic Crewneck", color: "Olive", price: 990, was: null, tag: null, img: "crew-olive", blurb: "Heavyweight crewneck sweatshirt with ribbed cuffs and hem. Clean, warm, goes with everything.", fabric: "400gsm cotton fleece. Made in Egypt." },
  { id: "puffer-vest-black", cat: "outerwear", name: "Midnight Puffer Vest", color: "Black", price: 1690, was: 1990, tag: "Limited", img: "vest-black", blurb: "Matte lightweight puffer vest. Layer it over hoodies from October to April.", fabric: "Recycled fill, matte nylon shell. Made in Egypt." },
  { id: "linen-shirt-white", cat: "tshirts", name: "Resort Linen Shirt", color: "White", price: 1090, was: null, tag: "New in", img: "shirt-linen", blurb: "Relaxed camp-collar shirt in breathable Egyptian linen. From the city to the North Coast.", fabric: "100% Egyptian linen. Made in Egypt." },
  { id: "signature-hoodie-stone", cat: "hoodies", name: "Signature Heavyweight Hoodie", color: "Stone", price: 1290, was: 1590, tag: null, img: "hoodie-stone", blurb: "The same flagship 450gsm hoodie in stone grey, with tonal chest embroidery.", fabric: "450gsm 100% cotton fleece. Garment washed. Made in Egypt." }
];
const prod = id => PRODUCTS.find(p => p.id === id);
const GOVS = ["Cairo", "Giza", "Alexandria", "Dakahlia", "Sharqia", "Gharbia", "Monufia", "Qalyubia", "Beheira", "Kafr El Sheikh", "Damietta", "Port Said", "Ismailia", "Suez", "Fayoum", "Beni Suef", "Minya", "Asyut", "Sohag", "Qena", "Luxor", "Aswan", "Red Sea", "New Valley", "Matrouh", "North Sinai", "South Sinai"];

/* ---- State ---- */
let user = null, cart = [];
try { cart = JSON.parse(localStorage.getItem("vibes_cart") || "[]").filter(i => prod(i.id)); } catch { cart = []; }
const saveCart = () => { localStorage.setItem("vibes_cart", JSON.stringify(cart)); paintCartCount(); };
let ordersUn = null, myOrders = [];

/* ---- Toast ---- */
let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2800); }

/* ---- Background FX (lightweight plexus, pauses offscreen) ---- */
(function fx() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = $("#fx"), ctx = cv.getContext("2d");
  let W, H, pts = [], raf, mx = .5, my = .5;
  const DPR = Math.min(devicePixelRatio || 1, 1.5);
  function size() { W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; const n = Math.min(70, Math.floor(W * H / 26000)); pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28, r: Math.random() * 1.6 + .6 })); }
  size(); addEventListener("resize", size);
  addEventListener("pointermove", e => { mx = e.clientX / W; my = e.clientY / H; }, { passive: true });
  function tick() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.save(); ctx.scale(DPR, DPR);
    const ox = (mx - .5) * 26, oy = (my - .5) * 26;
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
      if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
    }
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
      if (d < 16900) { const al = (1 - d / 16900) * .14; ctx.strokeStyle = `rgba(200,245,66,${al})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x + ox, a.y + oy); ctx.lineTo(b.x + ox, b.y + oy); ctx.stroke(); }
    }
    for (const p of pts) { ctx.fillStyle = "rgba(241,238,231,.35)"; ctx.beginPath(); ctx.arc(p.x + ox, p.y + oy, p.r, 0, 7); ctx.fill(); }
    ctx.restore();
    raf = requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { cancelAnimationFrame(raf); tick(); } else cancelAnimationFrame(raf); });
  io.observe($("#bgfx"));
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancelAnimationFrame(raf); else tick(); });
})();

/* ---- Marquee ---- */
(function () { const items = ["Free shipping over " + money(SHIP_FREE_OVER), "Cash on delivery, anywhere in Egypt", ...(INSTAPAY_ENABLED ? ["InstaPay accepted"] : []), "Made in Egypt", "Premium heavyweight fabrics"]; $("#marqueeTop").innerHTML = (items.concat(items)).map(i => `<span>${i}&nbsp;&nbsp;✦</span>`).join(""); })();

/* ---- Reveal on scroll ---- */
const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); rio.unobserve(e.target); } }), { threshold: .12 });
const watchReveal = r => $$(".reveal", r).forEach(el => rio.observe(el));

/* ---- Product card ---- */
function card(p, d = 0) {
  const off = p.was ? Math.round((1 - p.price / p.was) * 100) : 0;
  return `<a class="card reveal reveal-d${d}" href="#/product/${p.id}">
    <div class="card__img">
      ${p.was ? `<span class="card__tag">-${off}%</span>` : p.tag ? `<span class="card__tag card__tag--new">${p.tag}</span>` : ""}
      <img class="base" src="/img/${p.img}-1.jpg" alt="${esc(p.name)} - ${esc(p.color)}" loading="lazy">
      <img class="alt" src="/img/${p.img}-2.jpg" alt="" loading="lazy" aria-hidden="true">
      <div class="card__sizes">${(p.oneSize ? ["One size"] : SIZES).map(s => `<button type="button" data-quick="${p.id}" data-size="${s}">+ ${s}</button>`).join("")}</div>
    </div>
    <div class="card__info">
      <div class="card__name">${esc(p.name)}</div>
      <div class="card__sub">${esc(p.color)}</div>
      <div class="price">${money(p.price)}${p.was ? `<s>${money(p.was)}</s><span class="off">Save ${money(p.was - p.price)}</span>` : ""}</div>
    </div></a>`;
}

/* ---- Views ---- */
function vHome() {
  const news = PRODUCTS.filter(p => p.tag === "New in").concat(PRODUCTS.filter(p => !p.tag)).slice(0, 4);
  const best = PRODUCTS.filter(p => p.tag === "Best seller" || p.tag === "Limited").slice(0, 4);
  return `
  <section class="hero">
    <div class="hero__img"><img id="heroImg" src="/img/hero.jpg" alt="VIBES streetwear campaign" fetchpriority="high"></div>
    <div class="hero__inner">
      <div class="hero__kicker reveal">New drop — Winter 26</div>
      <h1 class="reveal reveal-d1">Wear the <em>vibe.</em><br>Not the price tag.</h1>
      <p class="reveal reveal-d2">Premium Egyptian streetwear. Heavyweight fabrics, honest construction and fair Egyptian prices. Cash on delivery, anywhere in Egypt.</p>
      <div class="hero__ctas reveal reveal-d3">
        <a class="btn btn--acid" href="#/shop">Shop the drop</a>
        <a class="btn btn--ghost" href="#/shop/hoodies">Hoodies</a>
      </div>
      <div class="hero__stats reveal reveal-d3">
        <div><b>450gsm</b><span>Heavyweight fleece</span></div>
        <div><b>27</b><span>Governorates served</span></div>
        <div><b>100%</b><span>Made in Egypt</span></div>
      </div>
    </div>
  </section>
  <section class="sec sec--bone">
    <div class="sec__head reveal"><h2>New in</h2><a class="lnk" href="#/shop">View all</a></div>
    <div class="grid">${news.map((p, i) => card(p, i % 3)).join("")}</div>
  </section>
  <section class="split">
    <a class="split__cell" href="#/shop/hoodies"><img src="/img/banner-hoodies.jpg" alt="Hoodies collection" loading="lazy"><div class="reveal"><h3>Hoodies &amp; Crews</h3><span>Shop now</span></div></a>
    <a class="split__cell" href="#/shop/tshirts"><img src="/img/banner-tees.jpg" alt="T-shirts collection" loading="lazy"><div class="reveal"><h3>T-Shirts &amp; Shirts</h3><span>Shop now</span></div></a>
  </section>
  <section class="sec">
    <div class="sec__head reveal"><h2>Best sellers</h2><a class="lnk" href="#/shop">View all</a></div>
    <div class="grid">${best.map((p, i) => card(p, i % 3)).join("")}</div>
  </section>
  <section class="edit">
    <div class="edit__img reveal"><img src="/img/editorial.jpg" alt="VIBES atelier" loading="lazy"></div>
    <div>
      <h2 class="reveal">Premium fabric.<br><em>Egyptian price.</em></h2>
      <p class="reveal reveal-d1">We started VIBES because "premium" in Egypt usually means an imported logo and a markup that makes no sense. We make the same heavyweight fabrics and oversized fits the big streetwear brands use, cut and sewn here, priced for here.</p>
      <ul class="ticks reveal reveal-d2">
        <li>450gsm heavyweight cotton fleece</li>
        <li>Garment-washed, pre-shrunk fits</li>
        <li class="pmrow">${ICON_CASH} Cash on delivery${INSTAPAY_ENABLED ? " &amp; " + ICON_IP : ""}</li>
        <li>Free shipping over ${money(SHIP_FREE_OVER)}</li>
      </ul>
      <a class="btn btn--acid reveal reveal-d3" href="#/about">Our story</a>
    </div>
  </section>`;
}

function vShop(cat) {
  cat = cat || "all";
  const cname = (CATS.find(c => c[0] === cat) || CATS[0])[1];
  return `
  <div class="shophead"><h1>${cname}</h1><p class="muted">${PRODUCTS.filter(p => cat === "all" || p.cat === cat).length} products — prices in EGP, cash on delivery${INSTAPAY_ENABLED ? " or InstaPay" : ""}</p></div>
  <div class="shopbar">${CATS.map(c => `<a class="chip ${c[0] === cat ? "on" : ""}" href="#/shop/${c[0] === "all" ? "" : c[0]}">${c[1]}</a>`).join("")}
    <select id="sortSel" aria-label="Sort">
      <option value="feat">Featured</option><option value="lo">Price: low to high</option><option value="hi">Price: high to low</option>
    </select></div>
  <div class="shopgrid"><div class="grid" id="shopGrid"></div></div>`;
}
function paintShop(cat) {
  let list = PRODUCTS.filter(p => cat === "all" || p.cat === cat);
  const s = $("#sortSel")?.value;
  if (s === "lo") list = [...list].sort((a, b) => a.price - b.price);
  if (s === "hi") list = [...list].sort((a, b) => b.price - a.price);
  $("#shopGrid").innerHTML = list.map((p, i) => card(p, i % 3)).join("");
  watchReveal($("#view"));
}

function vPdp(id) {
  const p = prod(id);
  if (!p) return `<div class="page"><h1>Not found</h1><p>That product does not exist.</p></div>`;
  const off = p.was ? Math.round((1 - p.price / p.was) * 100) : 0;
  const sizes = p.oneSize ? ["One size"] : SIZES;
  return `
  <div class="pdp">
    <div class="pdp__gallery reveal">
      <img src="/img/${p.img}-1.jpg" alt="${esc(p.name)} front">
      <img src="/img/${p.img}-2.jpg" alt="${esc(p.name)} back">
    </div>
    <div class="pdp__info">
      <div class="pdp__crumb"><a href="#/shop">Shop</a> / <a href="#/shop/${p.cat}">${(CATS.find(c => c[0] === p.cat) || [])[1] || p.cat}</a></div>
      <h1>${esc(p.name)}</h1>
      <p class="muted">${esc(p.color)}</p>
      <div class="price">${money(p.price)}${p.was ? `<s>${money(p.was)}</s><span class="off">-${off}%</span>` : ""}</div>
      <div class="optlabel"><span>Select size</span></div>
      <div class="sizes" id="sizes">${sizes.map(s => `<button type="button" data-s="${s}">${s}</button>`).join("")}</div>
      <button class="btn btn--acid btn--full" id="addBtn">Add to cart — ${money(p.price)}</button>
      <div class="accordion">
        <details open><summary>Details</summary><p>${esc(p.blurb)}</p></details>
        <details><summary>Fabric &amp; care</summary><p>${esc(p.fabric)} Machine wash cold, inside out. Do not tumble dry.</p></details>
        <details><summary>Shipping &amp; returns</summary><p>Delivery in 2–5 working days anywhere in Egypt (${money(SHIP_FLAT)}, free over ${money(SHIP_FREE_OVER)}). Cash on delivery${INSTAPAY_ENABLED ? " or InstaPay" : ""}. Easy size exchange within 14 days.</p></details>
      </div>
    </div>
  </div>`;
}

function vCheckout() {
  if (!cart.length) return `<div class="page"><h1>Checkout</h1><div class="empty"><b>Your cart is empty</b>Add something first.<br><br><a class="btn btn--acid" href="#/shop">Shop now</a></div></div>`;
  const sub = cartSub(), ship = sub >= SHIP_FREE_OVER ? 0 : SHIP_FLAT;
  return `
  <div class="co">
    <h1>Checkout</h1>
    <form id="coForm">
      <div class="row2"><input id="coName" placeholder="Full name" required maxlength="80"><input id="coPhone" placeholder="Phone (01xxxxxxxxx)" required maxlength="30" inputmode="tel"></div>
      <div class="row2"><select id="coGov" required><option value="">Governorate…</option>${GOVS.map(g => `<option>${g}</option>`).join("")}</select><input id="coCity" placeholder="City / area" required maxlength="60"></div>
      <input id="coAddr" placeholder="Street address, building, apartment" required maxlength="200">
      <textarea id="coNotes" placeholder="Delivery notes (optional)" maxlength="400" rows="2"></textarea>
      <div class="optlabel"><span>Payment method</span></div>
      <label class="payopt on"><input type="radio" name="pm" value="cod" checked>${ICON_CASH}<span><b>Cash on delivery</b><p>Pay the courier when your order arrives. Available everywhere in Egypt.</p></span></label>
      ${INSTAPAY_ENABLED ? `<label class="payopt"><input type="radio" name="pm" value="instapay">${ICON_IP}<span><b>InstaPay</b><p>Transfer the total after placing the order, then submit your transfer reference. We verify and ship.</p></span></label>` : ""}
      <button class="btn btn--acid btn--full" id="coGo" type="submit">Place order — ${money(sub + ship)}</button>
      <small class="muted" id="coMsg"></small>
    </form>
    <div class="co__sum">
      <h3>Order summary</h3>
      ${cart.map(i => { const p = prod(i.id); return `<div class="totrow"><span>${esc(p.name)} · ${esc(i.size)} × ${i.qty}</span><span>${money(p.price * i.qty)}</span></div>`; }).join("")}
      <div class="totrow"><span>Shipping</span><span>${ship === 0 ? "Free" : money(ship)}</span></div>
      <div class="totrow totrow--big"><span>Total</span><span>${money(sub + ship)}</span></div>
    </div>
  </div>`;
}

function vAccount() {
  if (!user) return `<div class="page"><h1>Account</h1><p>Sign in to see your orders.</p><br><button class="btn btn--acid" id="acctOpenAuth">Sign in</button></div>`;
  return `
  <div class="page">
    <h1>My account</h1>
    ${user.emailVerified ? "" : `<div class="verify"><span>Please verify your email to place orders. Check your inbox.</span><button id="resendVer">Resend link</button></div>`}
    <p><b>${esc(user.displayName || "")}</b><br><span class="muted">${esc(user.email)}</span></p>
    <br><button class="btn btn--ghost btn--sm" id="signOutBtn">Sign out</button>
    <br><br><h3 style="font:700 1.1rem var(--disp);text-transform:uppercase">My orders</h3><br>
    <div id="ordersList">${myOrders.length ? "" : '<div class="empty"><b>No orders yet</b>When you order, track everything here.</div>'}</div>
  </div>`;
}
function orderHtml(b) {
  const canPay = INSTAPAY_ENABLED && b.paymentMethod === "instapay" && b.paymentStatus === "unpaid" && b.status !== "cancelled";
  const canCancel = b.status === "received";
  return `<div class="order">
    <div class="order__head"><b>${esc(b.ref)}</b><span class="statuspill ${esc(b.stage || "new")}">${esc(b.stage || "new")}</span></div>
    <div class="order__items">${(b.items || []).map(i => `<span>${esc(i.name)} · ${esc(i.size)} × ${i.qty} — ${money(i.price * i.qty)}</span>`).join("")}</div>
    <div class="totrow totrow--big"><span>Total</span><span>${money(b.total)}</span></div>
    <div class="muted pmrow">${b.paymentMethod === "cod" ? ICON_CASH + " Cash on delivery" : ICON_IP}  · ${esc(b.paymentStatus)}${b.paymentRef ? " · Ref: " + esc(b.paymentRef) : ""}</div>
    ${canPay ? `<div class="paybox">Send <b>${money(b.total)}</b> by InstaPay to <code>${INSTAPAY}</code> with note <code>${esc(b.ref)}</code>, then:
      <div class="payform"><input placeholder="InstaPay transfer reference" data-payref="${b.id}" maxlength="80"><button class="btn btn--acid btn--sm" data-paysub="${b.id}">Confirm</button></div></div>` : ""}
    ${b.paymentStatus === "submitted" ? `<div class="paybox">Transfer reference received. We are verifying it now.</div>` : ""}
    ${canCancel ? `<br><button class="citem__rm" data-cancel="${b.id}">Cancel order</button>` : ""}
  </div>`;
}

function vAbout() {
  return `<div class="page"><h1>Our story</h1>
  <p>VIBES started in Cairo with a simple frustration: the fits we loved from global streetwear brands cost two salaries after shipping and customs, and the local "premium" options were regular blanks with a markup.</p>
  <p>So we built our own. Heavyweight 450gsm fleece, 240gsm combed cotton, real Egyptian linen and denim — cut, washed and sewn in Egypt, and priced for the people who actually live here.</p>
  <p>Every piece is made in small runs. When a drop sells out, it is gone.</p>
  <h3>Why our prices are different</h3>
  <p>No import duties, no middlemen, no fake "international brand" markup. Fair Egyptian prices for genuinely premium fabric.</p></div>`;
}
function vFaq() {
  return `<div class="page"><h1>Shipping &amp; returns</h1>
  <h3>Shipping</h3><p>We ship anywhere in Egypt within 2–5 working days. Shipping is ${money(SHIP_FLAT)}, and free on orders over ${money(SHIP_FREE_OVER)}.</p>
  <h3>Payment</h3><p>${INSTAPAY_ENABLED ? "Cash on delivery, or InstaPay transfer. If you choose InstaPay, transfer the order total after checkout and submit your transfer reference from your account page. We verify and ship the same day." : "Cash on delivery. Pay the courier when your order arrives, anywhere in Egypt."}</p>
  <h3>Returns &amp; exchanges</h3><p>Wrong size? We exchange within 14 days, unworn with tags. Refunds go back by InstaPay within 5 working days of receiving the return.</p></div>`;
}
function vContact() {
  return `<div class="page contact"><h1>Contact us</h1><p>Questions about an order, sizing or a drop? Message us here.</p>
  <form id="contactForm"><input id="ctText" placeholder="Your message" maxlength="300" required><button class="btn btn--acid">Send</button><small class="muted" id="ctMsg">${user ? "" : "Sign in first so we can reply to you."}</small></form></div>`;
}

/* ---- Router ---- */
function route() {
  const h = location.hash.replace(/^#\/?/, "");
  const [page, arg] = h.split("/");
  const v = $("#view");
  closeDrawers();
  if (page === "" ) v.innerHTML = vHome();
  else if (page === "shop") { v.innerHTML = vShop(arg); paintShop(arg || "all"); $("#sortSel").onchange = () => paintShop(arg || "all"); }
  else if (page === "product") v.innerHTML = vPdp(arg);
  else if (page === "checkout") v.innerHTML = vCheckout();
  else if (page === "account") v.innerHTML = vAccount();
  else if (page === "about") v.innerHTML = vAbout();
  else if (page === "faq") v.innerHTML = vFaq();
  else if (page === "contact") v.innerHTML = vContact();
  else v.innerHTML = vHome();
  scrollTo(0, 0);
  watchReveal(v);
  bindView(page, arg);
}
addEventListener("hashchange", route);

/* ---- Cart ---- */
const cartSub = () => cart.reduce((s, i) => s + prod(i.id).price * i.qty, 0);
function paintCartCount() { const n = cart.reduce((s, i) => s + i.qty, 0); const b = $("#cartCount"); b.textContent = n; b.hidden = !n; }
function addToCart(id, size) {
  const ex = cart.find(i => i.id === id && i.size === size);
  if (ex) ex.qty = Math.min(9, ex.qty + 1); else cart.push({ id, size, qty: 1 });
  saveCart(); paintCart(); openDrawer("cart"); toast("Added to cart");
}
function paintCart() {
  const body = $("#cartBody"), foot = $("#cartFoot");
  if (!cart.length) { body.innerHTML = `<div class="empty"><b>Your cart is empty</b>Fix that.</div>`; foot.innerHTML = ""; return; }
  body.innerHTML = cart.map((i, x) => { const p = prod(i.id); return `<div class="citem">
    <img src="/img/${p.img}-1.jpg" alt="">
    <div><h5>${esc(p.name)}</h5><div class="muted">${esc(p.color)} · ${esc(i.size)}</div>
      <div class="qty"><button data-q="-1" data-x="${x}">−</button><span>${i.qty}</span><button data-q="1" data-x="${x}">+</button></div></div>
    <div class="citem__right"><b>${money(p.price * i.qty)}</b><button class="citem__rm" data-rm="${x}">Remove</button></div>
  </div>`; }).join("");
  const sub = cartSub(), ship = sub >= SHIP_FREE_OVER ? 0 : SHIP_FLAT;
  foot.innerHTML = `
    <div class="totrow"><span>Subtotal</span><span>${money(sub)}</span></div>
    <div class="totrow"><span>Shipping</span><span>${ship === 0 ? "Free" : money(ship)}</span></div>
    <div class="totrow totrow--big"><span>Total</span><span>${money(sub + ship)}</span></div>
    <br><button class="btn btn--acid btn--full" id="goCo">Checkout</button>
    ${ship > 0 ? `<small class="muted">Add ${money(SHIP_FREE_OVER - sub)} more for free shipping.</small>` : ""}`;
  $("#goCo").onclick = () => { location.hash = "#/checkout"; };
}

/* ---- Drawers & modals ---- */
function openDrawer(which) {
  $("#scrim").hidden = false;
  if (which === "cart") { paintCart(); $("#cartDrawer").classList.add("open"); }
  else { paintAcct(); $("#acctDrawer").classList.add("open"); }
}
function closeDrawers() { $("#scrim").hidden = true; $$(".drawer").forEach(d => d.classList.remove("open")); }
$("#scrim").onclick = closeDrawers;
$("#cartClose").onclick = closeDrawers;
$("#acctClose").onclick = closeDrawers;
$("#cartBtn").onclick = () => openDrawer("cart");
$("#acctBtn").onclick = () => { user ? (location.hash = "#/account") : openAuth(); };
$("#burger").onclick = () => $("#mobmenu").classList.toggle("open");
$$("#mobmenu a").forEach(a => a.onclick = () => $("#mobmenu").classList.remove("open"));

/* ---- Auth ---- */
let authMode = "in";
function openAuth() { $("#authModal").hidden = false; }
$("#authX").onclick = () => $("#authModal").hidden = true;
$("#authSwitch").onclick = () => {
  authMode = authMode === "in" ? "up" : "in";
  $("#authTitle").textContent = authMode === "in" ? "Sign in" : "Create account";
  $("#authSub").textContent = authMode === "in" ? "Sign in to check out faster and track your orders." : "One account for orders, tracking and member drops.";
  $("#authName").hidden = authMode === "in";
  $("#authGo").textContent = authMode === "in" ? "Sign in" : "Create account";
  $("#authSwitch").textContent = authMode === "in" ? "New to VIBES? Create an account" : "Have an account? Sign in";
  $("#authMsg").textContent = "";
};
$("#authReset").onclick = async () => {
  const em = $("#authEmail").value.trim();
  if (!em) { $("#authMsg").textContent = "Type your email first."; return; }
  try { await sendPasswordResetEmail(auth, em); $("#authMsg").textContent = "Reset link sent. Check your inbox."; } catch { $("#authMsg").textContent = "Could not send the reset link."; }
};
$("#authForm").onsubmit = async e => {
  e.preventDefault();
  const em = $("#authEmail").value.trim(), pw = $("#authPass").value;
  $("#authGo").disabled = true;
  try {
    if (authMode === "up") {
      const name = $("#authName").value.trim();
      if (name.length < 2) { $("#authMsg").textContent = "Type your full name."; $("#authGo").disabled = false; return; }
      const cr = await createUserWithEmailAndPassword(auth, em, pw);
      await updateProfile(cr.user, { displayName: name });
      await setDoc(doc(db, "users", cr.user.uid), { name, email: em, phone: "", createdAt: serverTimestamp() }, { merge: true });
      await sendEmailVerification(cr.user);
      $("#authModal").hidden = true;
      toast("Account created. Check your inbox to verify your email.");
    } else {
      await signInWithEmailAndPassword(auth, em, pw);
      $("#authModal").hidden = true;
      toast("Welcome back");
    }
  } catch (err) {
    const m = { "auth/invalid-credential": "Wrong email or password.", "auth/email-already-in-use": "That email already has an account. Sign in instead.", "auth/weak-password": "Password needs at least 6 characters.", "auth/invalid-email": "That email does not look right.", "auth/too-many-requests": "Too many attempts. Wait a minute and try again." }[err.code];
    $("#authMsg").textContent = m || "Something went wrong. Try again.";
  }
  $("#authGo").disabled = false;
};

/* ---- Account drawer ---- */
async function paintAcct() {
  const el = $("#acctBody");
  if (!user) { el.innerHTML = `<p class="muted">Sign in to track orders and check out faster.</p><br><button class="btn btn--acid btn--full" id="dAuth">Sign in / Create account</button>`; $("#dAuth").onclick = () => { closeDrawers(); openAuth(); }; return; }
  const prof = await getDoc(doc(db, "users", user.uid)).catch(() => null);
  const p = prof && prof.exists() ? prof.data() : {};
  el.innerHTML = `
    ${user.emailVerified ? "" : `<div class="verify"><span>Verify your email to order.</span><button id="dVer">Resend</button></div>`}
    <p><b>${esc(user.displayName || p.name || "")}</b><br><span class="muted">${esc(user.email)}</span></p><br>
    <button class="btn btn--ghost btn--full" id="dOrders">My orders</button>
    <button class="btn btn--ghost btn--full" id="dOut" style="margin-top:.5rem">Sign out</button>`;
  $("#dOut").onclick = async () => { await signOut(auth); closeDrawers(); toast("Signed out"); };
  $("#dOrders").onclick = () => location.hash = "#/account";
  const v = $("#dVer"); if (v) v.onclick = async () => { try { await sendEmailVerification(user); toast("Verification email sent"); } catch { toast("Wait a minute before resending"); } };
}

/* ---- Orders (account page live feed) ---- */
function watchOrders() {
  ordersUn && ordersUn(); ordersUn = null; myOrders = [];
  if (!user) return;
  ordersUn = onSnapshot(query(collection(db, "orders"), where("uid", "==", user.uid)), s => {
    myOrders = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    const el = $("#ordersList");
    if (el) el.innerHTML = myOrders.map(orderHtml).join("") || '<div class="empty"><b>No orders yet</b></div>';
  }, () => {});
}

/* ---- Auth state ---- */
onAuthStateChanged(auth, u => { user = u; watchOrders(); if (location.hash.startsWith("#/account") || location.hash.startsWith("#/checkout")) route(); });

/* ---- Per-view bindings ---- */
function bindView(page, arg) {
  const v = $("#view");
  if (page === "") {
    const img = $("#heroImg");
    addEventListener("scroll", () => { if (img) img.style.transform = `translateY(${scrollY * .18}px)`; }, { passive: true });
  }
  if (page === "product") {
    const p = prod(arg); if (!p) return;
    let size = null;
    $$("#sizes button", v).forEach(b => b.onclick = () => { $$("#sizes button", v).forEach(x => x.classList.remove("on")); b.classList.add("on"); size = b.dataset.s; });
    $("#addBtn").onclick = () => { if (!size) { toast("Pick a size first"); return; } addToCart(p.id, size); };
  }
  if (page === "checkout") {
    const f = $("#coForm"); if (!f) return;
    $$(".payopt input", f).forEach(r => r.onchange = () => $$(".payopt", f).forEach(l => l.classList.toggle("on", l.contains(f.querySelector("input:checked")))));
    if (user) { $("#coName").value = user.displayName || ""; }
    f.onsubmit = placeOrder;
  }
  if (page === "account") {
    const so = $("#signOutBtn"); if (so) so.onclick = async () => { await signOut(auth); toast("Signed out"); };
    const rv = $("#resendVer"); if (rv) rv.onclick = async () => { try { await sendEmailVerification(user); toast("Verification email sent"); } catch { toast("Wait a minute before resending"); } };
    const oa = $("#acctOpenAuth"); if (oa) oa.onclick = openAuth;
    const el = $("#ordersList"); if (el && myOrders.length) el.innerHTML = myOrders.map(orderHtml).join("");
  }
  if (page === "contact") {
    $("#contactForm").onsubmit = async e => {
      e.preventDefault();
      if (!user) { $("#ctMsg").textContent = "Sign in first so we can reply to you."; openAuth(); return; }
      const text = $("#ctText").value.trim();
      if (text.length < 3) return;
      try { await addDoc(collection(db, "chat_logs"), { uid: user.uid, email: user.email, text, createdAt: serverTimestamp() }); $("#ctText").value = ""; $("#ctMsg").textContent = "Sent. We usually reply within a day."; }
      catch { $("#ctMsg").textContent = "Could not send. Try again."; }
    };
  }
}

/* ---- Place order ---- */
async function placeOrder(e) {
  e.preventDefault();
  if (!user) { toast("Sign in to place your order"); openAuth(); return; }
  await user.reload();
  if (user.emailVerified) await user.getIdToken(true);
  if (!user.emailVerified) { toast("Verify your email first — we sent you a link"); location.hash = "#/account"; return; }
  if (!cart.length) return;
  const pm = $("#coForm input[name=pm]:checked").value;
  const name = $("#coName").value.trim(), phone = $("#coPhone").value.trim(), gov = $("#coGov").value, city = $("#coCity").value.trim(), addr = $("#coAddr").value.trim(), notes = $("#coNotes").value.trim();
  if (name.length < 3 || phone.length < 10 || !gov || city.length < 2 || addr.length < 6) { $("#coMsg").textContent = "Please complete all delivery details."; return; }
  const sub = cartSub(), ship = sub >= SHIP_FREE_OVER ? 0 : SHIP_FLAT, total = sub + ship;
  const ref = "VIB-" + Math.floor(1000 + Math.random() * 9000);
  const btn = $("#coGo"); btn.disabled = true; btn.textContent = "Placing order…";
  try {
    await setDoc(doc(db, "users", user.uid), { name, phone, governorate: gov, city, address: addr, email: user.email }, { merge: true });
    await addDoc(collection(db, "orders"), {
      uid: user.uid, email: user.email, name, phone, governorate: gov, city, address: addr, notes: notes.slice(0, 400),
      items: cart.map(i => { const p = prod(i.id); return { id: p.id, name: p.name, color: p.color, size: i.size, qty: i.qty, price: p.price }; }),
      subtotal: sub, shipping: ship, total, ref,
      status: "received", stage: "new", paymentMethod: pm,
      paymentStatus: pm === "cod" ? "cod" : "unpaid", paymentRef: "",
      createdAt: serverTimestamp()
    });
    cart = []; saveCart();
    toast(pm === "cod" ? "Order placed — pay the courier on delivery" : "Order placed — send the InstaPay transfer");
    location.hash = "#/account";
  } catch { $("#coMsg").textContent = "Could not place the order. Try again."; btn.disabled = false; btn.textContent = "Place order"; }
}

/* ---- Global clicks ---- */
document.addEventListener("click", async e => {
  const q = e.target.closest("[data-quick]");
  if (q) { e.preventDefault(); addToCart(q.dataset.quick, q.dataset.size); return; }
  const qb = e.target.closest("[data-q]");
  if (qb) { const i = +qb.dataset.x; cart[i].qty += +qb.dataset.q; if (cart[i].qty < 1) cart.splice(i, 1); saveCart(); paintCart(); return; }
  const rm = e.target.closest("[data-rm]");
  if (rm) { cart.splice(+rm.dataset.rm, 1); saveCart(); paintCart(); return; }
  const ps = e.target.closest("[data-paysub]");
  if (ps) {
    const inp = document.querySelector(`[data-payref="${ps.dataset.paysub}"]`);
    const val = (inp?.value || "").trim();
    if (val.length < 4) { toast("Enter your InstaPay transfer reference"); return; }
    try {
      await user.reload();
      if (user.emailVerified) await user.getIdToken(true);
      const o = myOrders.find(x => x.id === ps.dataset.paysub) || {};
      await updateDoc(doc(db, "orders", ps.dataset.paysub), { paymentRef: val.slice(0, 80), paymentStatus: "submitted" });
      await addDoc(collection(db, "payments"), { orderId: ps.dataset.paysub, orderRef: o.ref || "", uid: user.uid, method: "instapay", transferRef: val.slice(0, 80), amount: o.total || 0, status: "submitted", createdAt: serverTimestamp() });
      toast("Thank you. We will verify your transfer.");
    } catch { toast("Could not save. Try again."); }
    return;
  }
  const cx = e.target.closest("[data-cancel]");
  if (cx) { try { await updateDoc(doc(db, "orders", cx.dataset.cancel), { status: "cancelled" }); toast("Order cancelled"); } catch { toast("Could not cancel"); } }
});

/* ---- Search ---- */
$("#searchBtn").onclick = () => { $("#searchModal").hidden = false; $("#searchInput").focus(); };
$("#searchX").onclick = () => $("#searchModal").hidden = true;
$("#searchInput").oninput = e => {
  const q = e.target.value.trim().toLowerCase();
  const res = q.length < 2 ? [] : PRODUCTS.filter(p => (p.name + " " + p.color + " " + p.cat).toLowerCase().includes(q));
  $("#searchRes").innerHTML = res.map(p => `<a href="#/product/${p.id}" onclick="document.getElementById('searchModal').hidden=true"><img src="/img/${p.img}-1.jpg" alt=""><span>${esc(p.name)}<br><small class="muted">${esc(p.color)}</small></span><b>${money(p.price)}</b></a>`).join("") || (q.length >= 2 ? '<p class="muted">Nothing found.</p>' : "");
};

/* ---- Location modal ---- */
if (!localStorage.getItem("vibes_loc")) $("#locModal").hidden = false;
$("#locGo").onclick = () => { localStorage.setItem("vibes_loc", "EG-EGP"); $("#locModal").hidden = true; };

/* ---- Newsletter ---- */
$("#newsForm").onsubmit = e => { e.preventDefault(); const em = $("#newsEmail").value.trim(); if (!em) return; localStorage.setItem("vibes_news", em); $("#newsMsg").textContent = "You're in. Watch your inbox for the next drop."; $("#newsEmail").value = ""; };

/* ---- Music ---- */
(function () {
  const a = $("#bgm"), btn = $("#musicBtn");
  if (!a || !btn) return;
  a.volume = 0.25;
  const KEY = "vibes-music";
  const pref = () => localStorage.getItem(KEY) !== "off";
  const paint = () => { const on = pref() && !a.paused; btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", on ? "true" : "false"); $("#musOn").hidden = !on; $("#musOff").hidden = on; };
  let started = false;
  const tryStart = () => { if (started || !pref()) return; a.play().then(() => { started = true; paint(); }).catch(() => {}); };
  window.addEventListener("pointerdown", tryStart);
  window.addEventListener("keydown", tryStart);
  btn.addEventListener("click", e => {
    e.stopPropagation();
    if (a.paused) { localStorage.setItem(KEY, "on"); a.volume = 0.25; a.play().then(() => { started = true; paint(); }).catch(() => {}); }
    else { localStorage.setItem(KEY, "off"); a.pause(); paint(); }
  });
  paint();
})();

paintCartCount();
route();
