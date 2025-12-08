
// public/js/app.js
// UI logika: login (JWT), přepínání view, načítání položek/pozic/kategorií,
// příjem položky, rezervace + výpis a VÝDEJ/ZRUŠIT, přesun (bez delta množství), logy.

const apiItems = "/api/items";
const apiUsers = "/api/users";
const apiPositions = "/api/positions";
const apiCategories = "/api/categories";
const apiReservations = "/api/reservations";
const apiLogs = "/api/logs";

let token = localStorage.getItem("token") ?? null;
let perms = {};
let _itemsCache = null; // cache pro mapování item_id -> "name (code)"

// ---- Auth headers
function authHeaders() {
  const h = { "Content-Type": "application/json" };
  if (token) h["Authorization"] = `Bearer ${token}`;
  return h;
}

// ---- Přepínání pohledů
function switchView(view) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(`view-${view}`).classList.add("active");
  document.querySelectorAll(".sidebar .nav-link").forEach(b => b.classList.remove("active"));
  document.querySelector(`.sidebar .nav-link[data-view="${view}"]`)?.classList.add("active");

  if (view === "dashboard") {
    loadItems();
  }
  if (view === "receiving") {
    fillReceivingSelectors();
  }
  if (view === "reservation") {
    loadItemsForSelect("res-item-select");
    listReservations();
  }
  if (view === "transfers") {
    loadItemsForSelect("mv-item-select");
    fillMoveSelector();
  }
  if (view === "logs") {
    loadLogs();
  }
}
document.querySelectorAll(".sidebar .nav-link").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

// ---- Aplikace práv
function applyPerms(p) {
  perms = p ?? {};
  document.getElementById("nav-receiving").style.display = perms.createItem ? "" : "none";
  document.getElementById("nav-reservation").style.display = (perms.reserve || perms.commit || perms.release) ? "" : "none";
  document.getElementById("nav-transfers").style.display = (perms.editLocation || perms.editQuantity) ? "" : "none";
  document.getElementById("nav-logs").style.display = perms.deleteItem ? "" : "none"; // admin flag
}

// ---- Dashboard metrics
function computeMetrics(items) {
  const totalProducts = items.length;
  const totalInventory = items.reduce((sum, it) => sum + Number(it.quantity ?? 0), 0);
  document.getElementById("metric-total-products").textContent = totalProducts.toLocaleString("cs-CZ");
  document.getElementById("metric-total-inventory").textContent = totalInventory.toLocaleString("cs-CZ");
}

// ---- Render tabulek
function positionLabel(p) { return `${p.section}-${p.rack}-${p.shelf}`; }

function renderItemsTable(targetId, items) {
  const tbody = document.querySelector(`#${targetId} tbody`);
  tbody.innerHTML = (items ?? []).map(i => {
    const pos = i.position_idLabel ?? i.location ?? "";
    const cat = i.category_idLabel ?? "";
    return `
      <tr>
        <td>${i.id}</td>
        <td>${i.code ?? ""}</td>
        <td>${i.name ?? ""}</td>
        <td>${i.quantity ?? 0}</td>
        <td>${i.reserved ?? 0}</td>
        <td>${pos}</td>
        <td>${cat}</td>
        <td class="actions">
          <button class="btn btn-blue btn-detail" data-id="${i.id}">Detail</button>
          <button class="btn btn-green btn-edit-qty" data-id="${i.id}">Edit qty</button>
          <button class="btn btn-green btn-edit-name" data-id="${i.id}">Edit name</button>
          <button class="btn btn-danger btn-remove" data-id="${i.id}">Delete</button>
        </td>
      </tr>`;
  }).join("");
  tbody.querySelectorAll(".btn-detail").forEach(b => b.onclick = onDetail);
  tbody.querySelectorAll(".btn-edit-qty").forEach(b => b.onclick = onEditQtyInline);
  tbody.querySelectorAll(".btn-edit-name").forEach(b => b.onclick = onEditNameInline);
  tbody.querySelectorAll(".btn-remove").forEach(b => b.onclick = onRemove);
}

// ---- Načítání dat (items + dekorace pozice/kategorie)
async function loadItems() {
  const res = await fetch(apiItems);
  if (!res.ok) { console.error("GET /api/items failed:", res.status, await res.text()); return; }
  const items = await res.json();

  const [positions, categories] = await Promise.all([
    fetch(apiPositions).then(r => r.ok ? r.json() : []),
    fetch(apiCategories).then(r => r.ok ? r.json() : []),
  ]);
  const posMap = Object.fromEntries((positions ?? []).map(p => [p.id, positionLabel(p)]));
  const catMap = Object.fromEntries((categories ?? []).map(c => [c.id, c.name]));

  const decorated = items.map(i => ({
    ...i,
    position_idLabel: i.position_id ? posMap[i.position_id] ?? "" : "",
    category_idLabel: i.category_id ? catMap[i.category_id] ?? "" : "",
  }));

  renderItemsTable("items-table", decorated);
  renderItemsTable("items-table-2", decorated);
  computeMetrics(items);

  _itemsCache = items; // pro rezervace (bonus: name v tabulce)
}

// ---- Server search
async function serverSearch() {
  const mode = document.getElementById("search-mode").value;
  const query = document.getElementById("search-server-query").value;
  if (!query || !query.trim()) { alert("Zadej dotaz."); return; }
  const url = `${apiItems}/search?mode=${encodeURIComponent(mode)}&query=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) { alert(`Chyba: HTTP ${res.status}: ${await res.text()}`); return; }
  const items = await res.json();
  renderItemsTable("items-table", items);
  renderItemsTable("items-table-2", items);
  computeMetrics(items);
}

// ---- Row actions (detail/edit/delete)
async function onDetail(e) {
  const id = e.currentTarget.dataset.id;
  const res = await fetch(`${apiItems}/${id}`);
  if (!res.ok) { alert(`Detail error: ${res.status}`); return; }
  const it = await res.json();
  alert(`Detail:\nID: ${it.id}\nKód: ${it.code}\nNázev: ${it.name}\nQty: ${it.quantity}\nRezervováno: ${it.reserved}\nPozice: ${it.position_id ?? ""}\nKategorie: ${it.category_id ?? ""}`);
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

// ---- Receiving (create item)
document.getElementById("btn-generate-code").onclick = () => {
  const code = String(Math.floor(Math.random() * 9_000_000) + 1_000_000);
  document.getElementById("rcv-code").value = code;
};
async function fillReceivingSelectors() {
  // Pozice – jen volné
  const pos = await fetch(`${apiPositions}?onlyFree=1`).then(r => r.ok ? r.json() : []);
  const selPos = document.getElementById("rcv-position");
  selPos.innerHTML = "";
  const optNoneP = document.createElement("option");
  optNoneP.value = ""; optNoneP.textContent = "(nevybráno)";
  selPos.appendChild(optNoneP);
  (pos ?? []).forEach(p => {
    const opt = document.createElement("option");
    opt.value = p.id; opt.textContent = positionLabel(p);
    selPos.appendChild(opt);
  });

  // Kategorie
  const cats = await fetch(`${apiCategories}`).then(r => r.ok ? r.json() : []);
  const selCat = document.getElementById("rcv-category");
  selCat.innerHTML = "";
  const optNoneC = document.createElement("option");
  optNoneC.value = ""; optNoneC.textContent = "(nevybráno)";
  selCat.appendChild(optNoneC);
  (cats ?? []).forEach(c => {
    const opt = document.createElement("option");
    opt.value = c.id; opt.textContent = c.name;
    selCat.appendChild(opt);
  });
}
document.getElementById("btn-receive").onclick = async () => {
  const payload = {
    code: document.getElementById("rcv-code").value || null,
    name: document.getElementById("rcv-name").value,
    description: document.getElementById("rcv-desc").value || null,
    quantity: Number(document.getElementById("rcv-qty").value ?? 0),
    position_id: document.getElementById("rcv-position").value || null,
    category_id: document.getElementById("rcv-category").value || null,
  };
  const res = await fetch(apiItems, { method: "POST", headers: authHeaders(), body: JSON.stringify(payload) });
  const out = document.getElementById("rcv-out");
  if (!res.ok) { out.textContent = `HTTP ${res.status}: ${await res.text()}`; return; }
  out.textContent = JSON.stringify(await res.json(), null, 2);
  await loadItems();
  await fillReceivingSelectors(); // obnov volné pozice
};

// ---- Roletky položek (pro rezervace i přesun)
async function loadItemsForSelect(selectId) {
  const el = document.getElementById(selectId);
  if (!el) return;
  el.innerHTML = "";
  const opt0 = document.createElement("option");
  opt0.value = ""; opt0.textContent = "– vyber položku –";
  el.appendChild(opt0);

  const [items, positions] = await Promise.all([
    fetch(apiItems).then(r => r.ok ? r.json() : []),
    fetch(apiPositions).then(r => r.ok ? r.json() : []),
  ]);
  const posMap = Object.fromEntries((positions ?? []).map(p => [p.id, positionLabel(p)]));

  (items ?? []).forEach(i => {
    const opt = document.createElement("option");
    const posLabel = i.position_id ? (posMap[i.position_id] ?? "bez pozice") : "bez pozice";
    opt.value = i.id;
    opt.textContent = `${i.name} (${i.code ?? "-"}) — ${posLabel}`;
    el.appendChild(opt);
  });

  _itemsCache = items; // aktualizace cache pro rezervace (bonus)
}

// ---- Reservation (list + výdej/zrušit)
async function listReservations() {
  const item_id = document.getElementById("res-filter-item").value || undefined;
  const user_id = document.getElementById("res-filter-user").value || undefined;
  const status = document.getElementById("res-filter-status").value || undefined;

  const qs = new URLSearchParams();
  if (item_id) qs.set("item_id", item_id);
  if (user_id) qs.set("user_id", user_id);
  if (status) qs.set("status", status);

  const res = await fetch(`${apiReservations}?${qs.toString()}`, { headers: authHeaders() });
  if (!res.ok) { alert(`List reservations error: ${res.status}`); return; }
  const list = await res.json();

  // BONUS: zobrazovat místo item_id -> "name (code)"
  if (!_itemsCache) _itemsCache = await fetch(apiItems).then(r => r.ok ? r.json() : []);
  const nameById = Object.fromEntries((_itemsCache ?? []).map(i => [i.id, `${i.name} (${i.code ?? "-"})`]));

  const tbody = document.querySelector("#res-table tbody");
  tbody.innerHTML = (list ?? []).map(r => `
    <tr class="${r.status}">
      <td>${r.id}</td>
      <td>${nameById[r.item_id] ?? r.item_id}</td>
      <td>${r.user_id ?? ""}</td>
      <td>${r.quantity}</td>
      <td class="status">${r.status}</td>
      <td>${r.created_at ?? ""}</td>
      <td class="actions">
        ${r.status === "reserved" ? `
          <button class="btn btn-green btn-res-commit" data-id="${r.id}">Výdej</button>
          <button class="btn btn-danger btn-res-cancel" data-id="${r.id}">Zrušit</button>
        ` : `<span class="muted">Hotovo</span>`}
      </td>
    </tr>
  `).join("");
  tbody.querySelectorAll(".btn-res-commit").forEach(b => b.onclick = onResCommit);
  tbody.querySelectorAll(".btn-res-cancel").forEach(b => b.onclick = onResCancel);
}
document.getElementById("btn-res-list").onclick = listReservations;

document.getElementById("btn-res-create").onclick = async () => {
  if (!token) {
    alert("Pro vytvoření rezervace se nejprve přihlašte.");
    document.getElementById("login-modal").showModal();
    return;
  }
  const item_id = document.getElementById("res-item-select").value;
  const qty = Number(document.getElementById("res-qty").value ?? 0);
  const out = document.getElementById("res-create-out");
  if (!item_id) { out.textContent = "Vyber položku."; return; }
  if (!Number.isFinite(qty) || qty <= 0) { out.textContent = "Zadej kladné množství."; return; }

  const res = await fetch(`${apiReservations}`, {
    method: "POST", headers: authHeaders(), body: JSON.stringify({ item_id, quantity: qty })
  });
  if (!res.ok) { out.textContent = `HTTP ${res.status}: ${await res.text()}`; return; }
  out.textContent = JSON.stringify(await res.json(), null, 2);
  await loadItems();
  await listReservations();
};

async function onResCommit(e) {
  const id = e.currentTarget.dataset.id;
  const res = await fetch(`${apiReservations}/${id}/commit`, { method: "POST", headers: authHeaders() });
  if (!res.ok) { alert(`Výdej error: ${res.status} ${await res.text()}`); return; }
  await loadItems();
  await listReservations();
}
async function onResCancel(e) {
  const id = e.currentTarget.dataset.id;
  const res = await fetch(`${apiReservations}/${id}/cancel`, { method: "POST", headers: authHeaders() });
  if (!res.ok) { alert(`Zrušit error: ${res.status} ${await res.text()}`); return; }
  await loadItems();
  await listReservations();
}

// ---- Transfers / adjust (bez delta množství)
async function fillMoveSelector() {
  const pos = await fetch(`${apiPositions}?onlyFree=1`).then(r => r.ok ? r.json() : []);
  const sel = document.getElementById("mv-position");
  sel.innerHTML = "";
  const opt0 = document.createElement("option");
  opt0.value = ""; opt0.textContent = "(bez změny)";
  sel.appendChild(opt0);
  (pos ?? []).forEach(p => {
    const opt = document.createElement("option");
    opt.value = p.id; opt.textContent = positionLabel(p);
    sel.appendChild(opt);
  });
}
document.getElementById("btn-move").onclick = async () => {
  const id = document.getElementById("mv-item-select").value;
  const newLocation = document.getElementById("mv-position").value || undefined;
  const out = document.getElementById("mv-out");
  if (!id) { out.textContent = "Vyber položku."; return; }

  const payload = { newLocation }; // bez deltaQuantity
  const res = await fetch(`${apiItems}/${id}/move-or-adjust`, {
    method: "POST", headers: authHeaders(), body: JSON.stringify(payload)
  });
  if (!res.ok) { out.textContent = `HTTP ${res.status}: ${await res.text()}`; return; }
  out.textContent = JSON.stringify(await res.json(), null, 2);
  await loadItems();
  await fillMoveSelector();
};

// ---- Logs
async function loadLogs() {
  const limit = Number(document.getElementById("logs-limit").value ?? 50);
  const res = await fetch(`${apiLogs}?limit=${limit}`, { headers: authHeaders() });
  if (!res.ok) { alert(`Logs error: ${res.status}`); return; }
  const rows = await res.json();
  const tbody = document.querySelector("#logs-table tbody");
  tbody.innerHTML = (rows ?? []).map(l => `
    <tr>
      <td>${l.timestamp ?? ""}</td>
      <td>${l.action ?? ""}</td>
      <td>${l.user_id ?? ""}</td>
      <td>${l.item_code ?? ""}</td>
      <td>${l.description ?? ""}</td>
    </tr>
  `).join("");
}
document.getElementById("btn-logs-load").onclick = loadLogs;

// ---- Global search
document.getElementById("btn-global-search").onclick = async () => {
  const q = document.getElementById("global-search").value;
  if (!q || !q.trim()) return;
  const url = `${apiItems}/search?mode=name&query=${encodeURIComponent(q)}`;
  const res = await fetch(url);
  if (!res.ok) { alert(`Global search error: ${res.status}`); return; }
  const items = await res.json();
  renderItemsTable("items-table", items);
  renderItemsTable("items-table-2", items);
  computeMetrics(items);
};
document.getElementById("btn-refresh").onclick = loadItems;
document.getElementById("btn-search-server").onclick = serverSearch;
document.getElementById("btn-reset-server").onclick = loadItems;

// ---- Login modal
const dlg = document.getElementById("login-modal");
document.getElementById("btn-login-open").onclick = () => dlg.showModal();
document.getElementById("btn-login-close").onclick = () => dlg.close();
document.getElementById("btn-login").onclick = async () => {
  const username = document.getElementById("login-username").value;
  const password = document.getElementById("login-password").value;
  const res = await fetch(`${apiUsers}/login`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password })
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

// ---- Logout
document.getElementById("btn-logout").onclick = () => {
  token = null;
  localStorage.removeItem("token");
  document.getElementById("user-info").textContent = "Nepřihlášen";
  applyPerms({});
  alert("Odhlášeno.");
};

// ---- Init
switchView("dashboard");
loadItems();
fillReceivingSelectors();
fillMoveSelector();
loadItemsForSelect("res-item-select");
loadItemsForSelect("mv-item-select");

// Načíst perms po refreshi
(async function loadMe(){
  if (!token) return;
  const res = await fetch(`${apiUsers}/me`, { headers: authHeaders() });
  if (!res.ok) return;
  const me = await res.json();
  document.getElementById("user-info").textContent = `${me.user.username} (${me.user.role})`;
  applyPerms(me.user.perms ?? {});
})();
