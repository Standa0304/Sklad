
// API base
const apiItems = "/api/items";
const apiUsers = "/api/users";

let token = localStorage.getItem("token") || null;
let perms = {};

function authHeaders() {
  const h = { "Content-Type": "application/json" };
  if (token) h["Authorization"] = `Bearer ${token}`;
  return h;
}

/* ---------- NAV / VIEW SWITCH ---------- */
function switchView(view) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(`view-${view}`).classList.add("active");
  document.querySelectorAll(".sidebar .nav-link").forEach(b => b.classList.remove("active"));
  document.querySelector(`.sidebar .nav-link[data-view="${view}"]`)?.classList.add("active");
}

document.querySelectorAll(".sidebar .nav-link").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

/* ---------- PERMISSIONS / UI ---------- */
function applyPerms(p) {
  perms = p || {};
  // Sidebar modules
  document.getElementById("nav-receiving").style.display   = perms.createItem ? "" : "none";
  document.getElementById("nav-reservation").style.display  = (perms.reserve || perms.commit || perms.release) ? "" : "none";
  document.getElementById("nav-transfers").style.display    = (perms.editLocation || perms.editQuantity) ? "" : "none";
  document.getElementById("nav-admin-users").style.display  = perms.deleteItem ? "" : "none"; // bereme deleteItem jako "admin"

  document.getElementById("nav-shipping").style.display     = "";    // placeholder
  document.getElementById("nav-reports").style.display      = "";    // placeholder
}

/* ---------- DASHBOARD METRICS ---------- */
function computeMetrics(items) {
  const totalProducts = items.length;
  const totalInventory = items.reduce((sum, it) => sum + Number(it.quantity ?? 0), 0);
  document.getElementById("metric-total-products").textContent = totalProducts.toLocaleString("cs-CZ");
  document.getElementById("metric-total-inventory").textContent = totalInventory.toLocaleString("cs-CZ");
}

/* ---------- TABLE RENDER ---------- */
function renderTable(items) {
  const tbody = document.querySelector("#items-table tbody");
  tbody.innerHTML = (items ?? []).map(i => {
    const id = i.id;
    return `
      <tr>
        <td>${id}</td>
        <td>${i.code ?? ""}</td>
        <td>${i.name ?? ""}</td>
        <td><span class="badge">${i.quantity ?? 0}</span></td>
        <td>${i.reserved ?? 0}</td>
        <td>${i.location ?? ""}</td>
        <td class="row-actions">
          <button class="secondary btn-detail" data-id="${id}">Detail</button>
          <button class="primary btn-edit-name" data-id="${id}" ${perms.editName ? "" : "disabled"}>EDIT name</button>
          <button class="primary btn-edit-qty" data-id="${id}" ${perms.editQuantity ? "" : "disabled"}>EDIT qty</button>
          <button class="danger btn-remove" data-id="${id}" ${perms.deleteItem ? "" : "disabled"}>Remove</button>
        </td>
      </tr>`;
  }).join("");

  // Bind row actions
  tbody.querySelectorAll(".btn-detail").forEach(b => b.onclick = onDetail);
  tbody.querySelectorAll(".btn-edit-name").forEach(b => b.onclick = onEditNameInline);
  tbody.querySelectorAll(".btn-edit-qty").forEach(b => b.onclick = onEditQtyInline);
  tbody.querySelectorAll(".btn-remove").forEach(b => b.onclick = onRemove);
}

/* ---------- LOAD ITEMS ---------- */
async function loadItems() {
  const res = await fetch(apiItems);
  if (!res.ok) { console.error("GET /api/items failed:", res.status, await res.text()); return; }
  const data = await res.json();
  renderTable(data);
  computeMetrics(data);
}

/* ---------- SERVER SEARCH ---------- */
async function serverSearch() {
  const mode = document.getElementById("search-mode").value;
  const query = document.getElementById("search-server-query").value;
  if (!query || !query.trim()) { alert("Zadej dotaz."); return; }
  const url = `${apiItems}/search?mode=${encodeURIComponent(mode)}&query=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) { alert(`Chyba: HTTP ${res.status}: ${await res.text()}`); return; }
  const data = await res.json();
  renderTable(data);
  computeMetrics(data);
}

/* ---------- ROW ACTIONS ---------- */
async function onDetail(e) {
  const id = e.currentTarget.dataset.id;
  const res = await fetch(`${apiItems}/${id}`);
  if (!res.ok) { alert(`Detail error: ${res.status}`); return; }
  const it = await res.json();
  alert(`Detail:\nID: ${it.id}\nCode: ${it.code}\nName: ${it.name}\nQty: ${it.quantity}\nReserved: ${it.reserved}\nLocation: ${it.location}`);
}

async function onEditNameInline(e) {
  const id = e.currentTarget.dataset.id;
  const newName = prompt("Nový název:");
  if (!newName) return;
  const res = await fetch(`${apiItems}/${encodeURIComponent(id)}/edit/name`, {
    method: "POST", headers: authHeaders(), body: JSON.stringify({ newName })
  });
  if (!res.ok) { alert(`EDIT name error: ${res.status} ${await res.text()}`); return; }
  await loadItems();
}

async function onEditQtyInline(e) {
  const id = e.currentTarget.dataset.id;
  const newQuantity = prompt("Nové množství (číslo):");
  if (newQuantity == null) return;
  const res = await fetch(`${apiItems}/${encodeURIComponent(id)}/edit/quantity`, {
    method: "POST", headers: authHeaders(), body: JSON.stringify({ newQuantity })
  });
  if (!res.ok) { alert(`EDIT qty error: ${res.status} ${await res.text()}`); return; }
  await loadItems();
}

async function onRemove(e) {
  const id = e.currentTarget.dataset.id;
  if (!confirm("Opravdu odstranit?")) return;
  const res = await fetch(`${apiItems}/${id}`, { method: "DELETE", headers: authHeaders() });
  if (!res.ok) { alert(`Remove error: ${res.status} ${await res.text()}`); return; }
  await loadItems();
}

/* ---------- RECEIVING ---------- */
document.getElementById("btn-receive").onclick = async () => {
  const payload = {
    code: document.getElementById("rcv-code").value,
    name: document.getElementById("rcv-name").value,
    quantity: Number(document.getElementById("rcv-qty").value || 0),
    location: document.getElementById("rcv-loc").value
  };
  const res = await fetch(apiItems, { method: "POST", headers: authHeaders(), body: JSON.stringify(payload) });
  const out = document.getElementById("rcv-out");
  if (!res.ok) { out.textContent = `HTTP ${res.status}: ${await res.text()}`; return; }
  out.textContent = JSON.stringify(await res.json(), null, 2);
  await loadItems();
};

document.getElementById("btn-generate-code").onclick = () => {
  const code = String(Math.floor(Math.random() * 9_000_000) + 1_000_000);
  document.getElementById("rcv-code").value = code;
};

/* ---------- RESERVATION ---------- */
async function callAction(id, action, amount) {
  const res = await fetch(`${apiItems}/${id}/${action}`, {
    method: "POST", headers: authHeaders(), body: JSON.stringify({ amount: Number(amount) })
  });
  if (!res.ok) { const text = await res.text(); throw new Error(`HTTP ${res.status}: ${text}`); }
  return res.json();
}
document.getElementById("btn-reserve").onclick = async () => {
  const id = document.getElementById("res-id").value;
  const amt = document.getElementById("res-amt").value;
  const out = document.getElementById("res-out");
  try {
    const r = await callAction(id, "reserve", amt);
    out.textContent = JSON.stringify(r, null, 2);
    await loadItems();
  } catch (e) { out.textContent = String(e.message || e); }
};
document.getElementById("btn-commit").onclick = async () => {
  const id = document.getElementById("res-id").value;
  const amt = document.getElementById("res-amt").value;
  const out = document.getElementById("res-out");
  try {
    const r = await callAction(id, "commit", amt);
    out.textContent = JSON.stringify(r, null, 2);
    await loadItems();
  } catch (e) { out.textContent = String(e.message || e); }
};
document.getElementById("btn-release").onclick = async () => {
  const id = document.getElementById("res-id").value;
  const amt = document.getElementById("res-amt").value;
  const out = document.getElementById("res-out");
  try {
    const r = await callAction(id, "release", amt);
    out.textContent = JSON.stringify(r, null, 2);
    await loadItems();
  } catch (e) { out.textContent = String(e.message || e); }
};

/* ---------- TRANSFERS / ADJUST ---------- */
document.getElementById("btn-move").onclick = async () => {
  const id = document.getElementById("mv-id").value;
  const dqInput = document.getElementById("mv-delta").value;
  const payload = {
    newLocation: document.getElementById("mv-loc").value || undefined,
    deltaQuantity: dqInput === "" ? undefined : Number(dqInput)
  };
  const res = await fetch(`${apiItems}/${id}/move-or-adjust`, {
    method: "POST", headers: authHeaders(), body: JSON.stringify(payload)
  });
  const out = document.getElementById("mv-out");
  if (!res.ok) { out.textContent = `HTTP ${res.status}: ${await res.text()}`; return; }
  out.textContent = JSON.stringify(await res.json(), null, 2);
  await loadItems();
};

/* ---------- LOGIN MODAL ---------- */
const dlg = document.getElementById("login-modal");
document.getElementById("btn-login-open").onclick = () => dlg.showModal();
document.getElementById("btn-login-close").onclick = () => dlg.close();

document.getElementById("btn-login").onclick = async () => {
  const username = document.getElementById("login-username").value;
  const password = document.getElementById("login-password").value;
  const res = await fetch(`${apiUsers}/login`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  const out = document.getElementById("login-out");
  if (!res.ok) { out.textContent = `HTTP ${res.status}: ${await res.text()}`; return; }
  const data = await res.json(); // { token, user, perms }
  token = data.token;
  localStorage.setItem("token", token);
  document.getElementById("user-info").textContent = `${data.user.fullName} (${data.user.role})`;
  applyPerms(data.perms);
  out.textContent = "Přihlášení OK.";
  dlg.close();
};

/* ---------- USERS ADMIN CREATE ---------- */
document.getElementById("btn-user-create").onclick = async () => {
  const username = document.getElementById("usr-username").value;
  const password = document.getElementById("usr-password").value;
  const role     = document.getElementById("usr-role").value;
  const fullName = document.getElementById("usr-fullname").value;
  const res = await fetch(`${apiUsers}/create`, {
    method: "POST", headers: authHeaders(),
    body: JSON.stringify({ username, password, role, fullName })
  });
  const out = document.getElementById("usr-out");
  if (!res.ok) { out.textContent = `HTTP ${res.status}: ${await res.text()}`; return; }
  out.textContent = JSON.stringify(await res.json(), null, 2);
};

/* ---------- GLOBAL SEARCH (shortcut → server search by name) ---------- */
document.getElementById("btn-global-search").onclick = async () => {
  const q = document.getElementById("global-search").value;
  if (!q || !q.trim()) return;
  const url = `${apiItems}/search?mode=name&query=${encodeURIComponent(q)}`;
  const res = await fetch(url);
  if (!res.ok) { alert(`Global search error: ${res.status}`); return; }
  renderTable(await res.json());
};
document.getElementById("btn-refresh").onclick = loadItems;
document.getElementById("btn-search-server").onclick = serverSearch;
document.getElementById("btn-reset-server").onclick = loadItems;

/* ---------- LOGOUT ---------- */
document.getElementById("btn-logout").onclick = () => {
  token = null;
  localStorage.removeItem("token");
  document.getElementById("user-info").textContent = "Nepřihlášen";
  applyPerms({});
  alert("Odhlášeno.");
};

/* ---------- INIT ---------- */
switchView("dashboard");
loadItems();

// načti perms (pokud už je token)
(async function loadMe(){
  if (!token) return;
  const res = await fetch(`${apiUsers}/me`, { headers: authHeaders() });
  if (!res.ok) return;
  const me = await res.json();
  document.getElementById("user-info").textContent = `${me.user.username} (${me.user.role})`;
  applyPerms(me.user.perms || {});
})();
