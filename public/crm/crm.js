import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, addDoc, doc, getDoc, updateDoc, setDoc, deleteDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const app = initializeApp({ apiKey: "AIzaSyA2QjFuxXXYXo4mTkl1yBvkogh1naaeUTQ", authDomain: "vibes-store-mreda.firebaseapp.com", projectId: "vibes-store-mreda", appId: "1:600068725589:web:ca3b8674a9f6235c5caddc" });
const auth = getAuth(app), db = getFirestore(app);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = n => "EGP " + Math.round(n || 0).toLocaleString("en-US");
const date = t => t?.seconds ? new Date(t.seconds * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "-";

const D = { orders: [], payments: [], users: [], activity: [], chats: [], admins: [] };
const STAGES = [["new", "New"], ["processing", "Processing"], ["shipped", "Shipped"], ["delivered", "Delivered"], ["cancelled", "Cancelled"]];
const stage = o => o.stage || (o.status === "cancelled" ? "cancelled" : "new");
let me = null, view = "dashboard", sel = null, q = "", uns = [];

async function log(action, detail) { try { await addDoc(collection(db, "activity"), { by: me.email, action, detail: String(detail).slice(0, 200), createdAt: serverTimestamp() }); } catch { } }

/* ---- Auth ---- */
$("#go").onclick = async () => {
  $("#lerr").textContent = "";
  try { await signInWithEmailAndPassword(auth, $("#em").value.trim(), $("#pw").value); }
  catch { $("#lerr").textContent = "Sign in failed. Check email and password."; }
};
$("#out").onclick = () => signOut(auth);

onAuthStateChanged(auth, async u => {
  uns.forEach(f => f()); uns = [];
  $("#side").hidden = true; $("#main").hidden = true; $("#login").hidden = !!u; closePane();
  if (!u) return;
  const a = await getDoc(doc(db, "admins", u.uid));
  if (!a.exists()) { $("#login").hidden = false; $("#lerr").textContent = "This account is not an admin. Admin UID: " + u.uid; return; }
  me = u;
  $("#meMail").textContent = u.email;
  $("#side").hidden = false; $("#main").hidden = false; $("#login").hidden = true;
  ["orders", "payments", "users", "activity", "chats", "admins"].forEach(c =>
    uns.push(onSnapshot(collection(db, c), s => { D[c] = s.docs.map(d => ({ id: d.id, ...d.data() })); render(); }, () => {})));
  nav(); render();
});

/* ---- Nav ---- */
const NAV = [["dashboard", "Dashboard"], ["pipeline", "Pipeline"], ["orders", "Orders"], ["customers", "Customers"], ["payments", "Payments"], ["chats", "Inbox"], ["team", "Team"], ["activity", "Activity log"]];
function nav() {
  $("#nav").innerHTML = NAV.map(([k, l]) => {
    let b = "";
    if (k === "orders") { const n = D.orders.filter(o => stage(o) === "new").length; if (n) b = `<span class="bdg">${n}</span>`; }
    if (k === "payments") { const n = D.payments.filter(p => p.status === "submitted").length; if (n) b = `<span class="bdg">${n}</span>`; }
    if (k === "chats") { const n = D.chats.length; if (n) b = `<span class="bdg">${n}</span>`; }
    return `<button class="nv ${view === k ? "on" : ""}" data-v="${k}"><span>${l}</span>${b}</button>`;
  }).join("");
}
$("#nav").onclick = e => { const b = e.target.closest("[data-v]"); if (!b) return; view = b.dataset.v; q = ""; closePane(); nav(); render(); };

function closePane() { sel = null; $("#pane").hidden = true; }
function match(o, ...keys) { if (!q) return true; const s = q.toLowerCase(); return keys.some(k => String(o[k] || "").toLowerCase().includes(s)); }
const search = ph => `<div class="tools"><input id="q" placeholder="${ph}" value="${esc(q)}"></div>`;

function render() {
  if (!me) return;
  const m = { dashboard, pipeline, orders, customers, payments, chats, team, activity }[view] || dashboard;
  $("#main").innerHTML = m();
  const qi = $("#q"); if (qi) qi.oninput = () => { q = qi.value; render(); };
  if (sel) paneRender();
}

/* ---- Dashboard ---- */
function dashboard() {
  const O = D.orders.filter(o => stage(o) !== "cancelled");
  const paid = O.filter(o => o.paymentStatus === "paid" || (o.paymentMethod === "cod" && stage(o) === "delivered"));
  const rev = paid.reduce((s, o) => s + (o.total || 0), 0);
  const today = O.filter(o => o.createdAt?.seconds > Date.now() / 1000 - 86400);
  const open = D.orders.filter(o => !["delivered", "cancelled"].includes(stage(o)));
  const byStage = STAGES.map(([k, l]) => [l, D.orders.filter(o => stage(o) === k).length]);
  const max = Math.max(1, ...byStage.map(x => x[1]));
  const cats = {};
  O.forEach(o => (o.items || []).forEach(i => { const c = (i.id || "").split("-").pop(); cats[c] = (cats[c] || 0) + i.qty; }));
  const top = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxc = Math.max(1, ...top.map(x => x[1]));
  return `<h1>Dashboard</h1><p class="sub">VIBES store at a glance</p>
  <div class="grid k4">
    <div class="card kpi"><b>${D.orders.length}</b><span>Total orders</span></div>
    <div class="card kpi"><b>${today.length}</b><span>Orders last 24h</span></div>
    <div class="card kpi"><b>${open.length}</b><span>Open orders</span></div>
    <div class="card kpi"><b>${money(rev)}</b><span>Revenue (paid + delivered COD)</span></div>
  </div><br>
  <div class="grid k2">
    <div class="card"><h3>Orders by stage</h3>${byStage.map(([l, n]) => `<div class="bar"><span>${l}</span><i style="width:${Math.round(n / max * 100)}%"></i><b>${n}</b></div>`).join("")}</div>
    <div class="card"><h3>Top products (units)</h3>${top.map(([l, n]) => `<div class="bar"><span>${esc(l)}</span><i style="width:${Math.round(n / maxc * 100)}%"></i><b>${n}</b></div>`).join("") || '<p style="color:var(--mut)">No sales yet</p>'}</div>
  </div><br>
  <div class="card"><h3>Latest orders</h3>${oTable(D.orders.slice().sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).slice(0, 6))}</div>`;
}

/* ---- Orders ---- */
function oTable(rows) {
  return `<table><tr><th>Ref</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Stage</th><th>Placed</th></tr>
  ${rows.map(o => `<tr class="row" data-o="${o.id}"><td><b>${esc(o.ref)}</b></td><td>${esc(o.name)}<br><small style="color:var(--mut)">${esc(o.phone)}</small></td><td>${(o.items || []).map(i => `${esc(i.name)} · ${esc(i.size)} ×${i.qty}`).join("<br>")}</td><td>${money(o.total)}</td><td>${o.paymentMethod === "cod" ? "COD" : "InstaPay"}<br><span class="tag ${o.paymentStatus === "paid" ? "ok" : o.paymentStatus === "rejected" ? "bad" : o.paymentStatus === "submitted" ? "info" : ""}">${esc(o.paymentStatus)}</span></td><td><span class="tag ${stage(o) === "delivered" ? "ok" : stage(o) === "cancelled" ? "bad" : stage(o) === "shipped" ? "ship" : stage(o) === "processing" ? "info" : ""}">${stage(o)}</span></td><td>${date(o.createdAt)}</td></tr>`).join("") || '<tr><td colspan="7" style="color:var(--mut)">No orders yet</td></tr>'}</table>`;
}
function orders() {
  const rows = D.orders.filter(o => match(o, "ref", "name", "email", "phone", "city", "governorate")).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  return `<h1>Orders</h1><p class="sub">Every order from the website</p>${search("Search ref, name, phone, city")}<div class="card">${oTable(rows)}</div>`;
}

/* ---- Pipeline ---- */
function pipeline() {
  return `<h1>Pipeline</h1><p class="sub">Drag orders between stages</p><div class="kan">${STAGES.map(([k, l]) => {
    const list = D.orders.filter(o => stage(o) === k).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    return `<div class="col" data-stage="${k}"><h4>${l}<span>${list.length}</span></h4>${list.map(o => `<div class="lead" draggable="true" data-drag="${o.id}"><b>${esc(o.ref)}</b><small>${esc(o.name)}</small><small>${money(o.total)} · ${o.paymentMethod === "cod" ? "COD" : "InstaPay"}</small></div>`).join("")}</div>`;
  }).join("")}</div>`;
}
async function setStage(id, st) {
  const o = D.orders.find(x => x.id === id); if (!o || stage(o) === st) return;
  const patch = { stage: st };
  if (st === "cancelled") patch.status = "cancelled";
  if (st === "delivered" && o.paymentMethod === "cod") patch.paymentStatus = "paid";
  await updateDoc(doc(db, "orders", id), patch);
  log("Stage changed", `${o.ref}: ${stage(o)} -> ${st}`);
}

/* ---- Customers ---- */
function customers() {
  const rows = D.users.filter(u => match(u, "name", "email", "phone", "city"));
  return `<h1>Customers</h1><p class="sub">Everyone who registered on the website</p>${search("Search name, email, phone, city")}<div class="card"><table>
  <tr><th>Name</th><th>Email</th><th>Phone</th><th>City</th><th>Orders</th><th>Paid value</th><th>Joined</th></tr>
  ${rows.map(u => { const os = D.orders.filter(o => o.uid === u.id); return `<tr class="row" data-c="${u.id}"><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.phone || "")}</td><td>${esc(u.city || "")}</td><td>${os.length}</td><td>${money(os.filter(o => o.paymentStatus === "paid" || (o.paymentMethod === "cod" && stage(o) === "delivered")).reduce((s, o) => s + (o.total || 0), 0))}</td><td>${date(u.createdAt)}</td></tr>`; }).join("") || '<tr><td colspan="7" style="color:var(--mut)">No customers yet</td></tr>'}</table></div>`;
}

/* ---- Payments ---- */
function payments() {
  return `<h1>Payments</h1><p class="sub">InstaPay transfers submitted by customers. Check your InstaPay app, then mark as paid.</p><div class="card"><table>
  <tr><th>Order</th><th>Customer</th><th>Transfer ref</th><th>Amount</th><th>Status</th><th>Submitted</th><th></th></tr>
  ${D.payments.slice().sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map(p => `<tr><td><b>${esc(p.orderRef)}</b></td><td>${esc((D.users.find(u => u.id === p.uid) || {}).email || p.uid.slice(0, 8))}</td><td>${esc(p.transferRef)}</td><td>${money(p.amount)}</td><td><span class="tag ${p.status === "paid" ? "ok" : p.status === "rejected" ? "bad" : "info"}">${esc(p.status)}</span></td><td>${date(p.createdAt)}</td><td>${p.status === "submitted" ? `<button class="btn p" data-pm="${p.id}" data-v="paid">Mark paid</button> <button class="btn d" data-pm="${p.id}" data-v="rejected">Reject</button>` : ""}</td></tr>`).join("") || '<tr><td colspan="7" style="color:var(--mut)">No payments yet</td></tr>'}</table></div>`;
}

/* ---- Chats ---- */
function chats() {
  return `<h1>Inbox</h1><p class="sub">Messages sent from the website contact form</p><div class="card"><table><tr><th>When</th><th>Customer</th><th>Message</th></tr>
  ${D.chats.slice().sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map(c => `<tr><td>${date(c.createdAt)}</td><td>${esc(c.email)}</td><td>${esc(c.text)}</td></tr>`).join("") || '<tr><td colspan="3" style="color:var(--mut)">No messages yet</td></tr>'}</table></div>`;
}

/* ---- Team ---- */
function team() {
  return `<h1>Team</h1><p class="sub">Admins who can access this CRM. To add one, paste the user id they see on the CRM sign-in screen.</p>
  <div class="tools"><input id="adm" placeholder="User id of the new admin"><input id="admn" placeholder="Name / email (label)"><button class="btn p" id="addAdm">Add admin</button></div>
  <div class="card"><table><tr><th>User id</th><th>Label</th><th></th></tr>
  ${D.admins.map(a => `<tr><td>${esc(a.id)}</td><td>${esc(a.label || "")}</td><td>${a.id === me.uid ? "(you)" : `<button class="btn d" data-da="${a.id}">Remove</button>`}</td></tr>`).join("")}</table></div>`;
}

/* ---- Activity ---- */
function activity() {
  return `<h1>Activity log</h1><p class="sub">Every change made in the CRM</p><div class="card"><table><tr><th>When</th><th>By</th><th>Action</th><th>Detail</th></tr>
  ${D.activity.slice().sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map(a => `<tr><td>${date(a.createdAt)}</td><td>${esc(a.by)}</td><td>${esc(a.action)}</td><td>${esc(a.detail)}</td></tr>`).join("") || '<tr><td colspan="4" style="color:var(--mut)">No activity yet</td></tr>'}</table></div>`;
}

/* ---- Order pane ---- */
function paneRender() {
  const o = D.orders.find(x => x.id === sel); if (!o) { closePane(); return; }
  const u = D.users.find(x => x.id === o.uid) || {};
  $("#pane").hidden = false;
  $("#pane").innerHTML = `<button class="btn" id="px" style="float:right">✕</button>
  <h2>${esc(o.ref)}</h2><p class="sub">${date(o.createdAt)}</p>
  <dl class="dl">
    <dt>Customer</dt><dd>${esc(o.name)}<br>${esc(o.email)}<br>${esc(o.phone)}</dd>
    <dt>Deliver to</dt><dd>${esc(o.address)}, ${esc(o.city)}, ${esc(o.governorate)}</dd>
    <dt>Notes</dt><dd>${esc(o.notes || "-")}</dd>
    <dt>Items</dt><dd>${(o.items || []).map(i => `${esc(i.name)} (${esc(i.color)}) · ${esc(i.size)} ×${i.qty} — ${money(i.price * i.qty)}`).join("<br>")}</dd>
    <dt>Subtotal</dt><dd>${money(o.subtotal)}</dd>
    <dt>Shipping</dt><dd>${o.shipping === 0 ? "Free" : money(o.shipping)}</dd>
    <dt>Total</dt><dd><b>${money(o.total)}</b></dd>
    <dt>Payment</dt><dd>${o.paymentMethod === "cod" ? "Cash on delivery" : "InstaPay"} — ${esc(o.paymentStatus)}${o.paymentRef ? `<br>Ref: ${esc(o.paymentRef)}` : ""}</dd>
    <dt>Stage</dt><dd>${stage(o)}</dd>
  </dl>
  <div class="row2">${STAGES.filter(([k]) => k !== stage(o)).map(([k, l]) => `<button class="btn" data-st="${k}">${l}</button>`).join("")}</div>
  <div class="row2">
    ${o.paymentMethod === "instapay" && o.paymentStatus !== "paid" ? `<button class="btn p" data-pay="paid">Mark InstaPay paid</button>` : ""}
    ${o.paymentStatus === "submitted" ? `<button class="btn d" data-pay="rejected">Reject transfer</button>` : ""}
  </div>`;
  $("#px").onclick = closePane;
  $$("#pane [data-st]").forEach(b => b.onclick = () => setStage(sel, b.dataset.st));
  $$("#pane [data-pay]").forEach(b => b.onclick = async () => {
    const v = b.dataset.pay;
    await updateDoc(doc(db, "orders", sel), { paymentStatus: v });
    const p = D.payments.find(x => x.orderId === sel && x.status === "submitted");
    if (p) await updateDoc(doc(db, "payments", p.id), { status: v });
    log("Payment " + v, o.ref);
  });
}

/* ---- Global handlers ---- */
document.addEventListener("click", async e => {
  const orow = e.target.closest("[data-o]");
  if (orow) { sel = orow.dataset.o; paneRender(); return; }
  const crow = e.target.closest("[data-c]");
  if (crow) {
    const u = D.users.find(x => x.id === crow.dataset.c); if (!u) return;
    const os = D.orders.filter(o => o.uid === u.id);
    $("#pane").hidden = false;
    $("#pane").innerHTML = `<button class="btn" id="px" style="float:right">✕</button><h2>${esc(u.name || "")}</h2><p class="sub">${esc(u.email)}</p>
    <dl class="dl"><dt>Phone</dt><dd>${esc(u.phone || "-")}</dd><dt>Address</dt><dd>${esc([u.address, u.city, u.governorate].filter(Boolean).join(", ") || "-")}</dd><dt>Orders</dt><dd>${os.length}</dd></dl>
    ${os.map(o => `<div class="note"><b>${esc(o.ref)}</b> — ${money(o.total)} · ${stage(o)}<small>${date(o.createdAt)}</small></div>`).join("")}`;
    $("#px").onclick = closePane;
    return;
  }
  const pm = e.target.closest("[data-pm]");
  if (pm) {
    const p = D.payments.find(x => x.id === pm.dataset.pm); if (!p) return;
    await updateDoc(doc(db, "payments", p.id), { status: pm.dataset.v });
    if (p.orderId) await updateDoc(doc(db, "orders", p.orderId), { paymentStatus: pm.dataset.v });
    log("Payment " + pm.dataset.v, p.orderRef || p.transferRef);
    return;
  }
  const aa = e.target.closest("#addAdm");
  if (aa) {
    const id = $("#adm").value.trim(), label = $("#admn").value.trim();
    if (id.length < 10) return;
    await setDoc(doc(db, "admins", id), { label, role: "admin", addedBy: me.email, createdAt: serverTimestamp() });
    log("Admin added", label || id);
    return;
  }
  const da = e.target.closest("[data-da]");
  if (da) { await deleteDoc(doc(db, "admins", da.dataset.da)); log("Admin removed", da.dataset.da); }
});

/* ---- Drag & drop pipeline ---- */
document.addEventListener("dragstart", e => { const d = e.target.closest("[data-drag]"); if (d) e.dataTransfer.setData("text/plain", d.dataset.drag); });
document.addEventListener("dragover", e => { const c = e.target.closest("[data-stage]"); if (c) { e.preventDefault(); c.classList.add("over"); } });
document.addEventListener("dragleave", e => { const c = e.target.closest("[data-stage]"); if (c) c.classList.remove("over"); });
document.addEventListener("drop", e => { const c = e.target.closest("[data-stage]"); if (!c) return; e.preventDefault(); c.classList.remove("over"); const id = e.dataTransfer.getData("text/plain"); if (id) setStage(id, c.dataset.stage); });
