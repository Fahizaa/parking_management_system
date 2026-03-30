// Frontend helper for all pages (simple microproject style).

async function api(path, options) {
  const res = await fetch("/api" + path, {
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || ("Request failed: " + res.status));
  }
  return data;
}

function $(id) {
  return document.getElementById(id);
}

function showMessage(el, msg, isError) {
  if (!el) return;
  el.innerHTML = "";
  if (!msg) return;
  const div = document.createElement("div");
  div.className = "alert" + (isError ? " err" : "");
  div.textContent = msg;
  el.appendChild(div);
}

function renderSlots(container, slots) {
  if (!container) return;
  container.innerHTML = "";
  for (const s of slots) {
    const div = document.createElement("div");
    div.className = "slot " + (s.status === "available" ? "free" : "busy");
    const size = s.size ? String(s.size).toUpperCase() : "M";
    div.innerHTML = `<div class="num">Slot ${s.slot_id} <span class="muted">(${size})</span></div><div class="st">${s.status}</div>`;
    container.appendChild(div);
  }
}

function renderActiveVehicles(tbody, rows) {
  if (!tbody) return;
  tbody.innerHTML = "";
  if (!rows || rows.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="4" class="muted">No vehicles currently parked.</td>`;
    tbody.appendChild(tr);
    return;
  }
  for (const v of rows) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${v.vehicle_number}</td>
      <td>${v.driver_name}</td>
      <td>${v.slot_number}</td>
      <td>${new Date(v.entry_time).toLocaleString()}</td>
    `;
    tbody.appendChild(tr);
  }
}

async function initLogout() {
  const btn = $("logoutBtn");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    try {
      await api("/logout", { method: "POST" });
    } finally {
      location.href = "/login.html";
    }
  });
}

async function initLogin() {
  const form = $("loginForm");
  const msg = $("msg");
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    showMessage(msg, "", false);
    const username = $("username").value.trim();
    const password = $("password").value;
    try {
      await api("/login", { method: "POST", body: JSON.stringify({ username, password }) });
      location.href = "/dashboard.html";
    } catch (err) {
      showMessage(msg, err.message, true);
    }
  });
}

async function initDashboard() {
  const msg = $("msg");
  const slotsEl = $("slots");
  const tbody = $("activeVehiclesBody");
  if (!slotsEl && !tbody) return;

  try {
    const dash = await api("/dashboard", { method: "GET" });
    const slots = await api("/slots", { method: "GET" });

    $("totalVehicles").textContent = dash.stats.total_vehicles_parked;
    $("totalSlots").textContent = dash.stats.total_slots;
    $("availableSlots").textContent = dash.stats.available_slots;
    $("occupiedSlots").textContent = dash.stats.occupied_slots;

    renderSlots(slotsEl, slots.slots);
    renderActiveVehicles(tbody, dash.active_vehicles);
  } catch (err) {
    showMessage(msg, err.message + " (try logging in again)", true);
  }

  const addForm = $("addSlotsForm");
  if (addForm) {
    addForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const count = Number($("slotCount").value || 0);
      const size = ($("slotSize") && $("slotSize").value) ? $("slotSize").value : "M";
      try {
        await api("/slots/add", { method: "POST", body: JSON.stringify({ count, size }) });
        location.reload();
      } catch (err) {
        showMessage(msg, err.message, true);
      }
    });
  }

  const removeForm = $("removeSlotForm");
  if (removeForm) {
    removeForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const slotId = Number($("removeSlotId").value || 0);
      if (!slotId) {
        showMessage(msg, "Enter a valid slot id.", true);
        return;
      }
      try {
        await api("/slots/" + slotId, { method: "DELETE" });
        location.reload();
      } catch (err) {
        showMessage(msg, err.message, true);
      }
    });
  }
}

async function initVehicleEntry() {
  const form = $("entryForm");
  const msg = $("msg");
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    showMessage(msg, "", false);
    const vehicle_number = $("vehicle_number").value.trim();
    const driver_name = $("driver_name").value.trim();
    try {
      const out = await api("/vehicle-entry", {
        method: "POST",
        body: JSON.stringify({ vehicle_number, driver_name })
      });
      showMessage(
        msg,
        `Assigned slot ${out.vehicle.slot_number} at ${new Date(out.vehicle.entry_time).toLocaleString()}`,
        false
      );
      form.reset();
    } catch (err) {
      showMessage(msg, err.message, true);
    }
  });
}

async function initVehicleExit() {
  const form = $("exitForm");
  const msg = $("msg");
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    showMessage(msg, "", false);
    const vehicle_number = $("vehicle_number").value.trim();
    try {
      const out = await api("/vehicle-exit", {
        method: "POST",
        body: JSON.stringify({ vehicle_number })
      });
      const extra = (out.result && typeof out.result.extra_due !== "undefined") ? out.result.extra_due : null;
      const paidOk = (out.result && typeof out.result.paid_ok !== "undefined") ? out.result.paid_ok : null;
      let payNote = "";
      if (extra !== null && paidOk !== null) {
        payNote = paidOk ? " (paid OK)" : ` (extra due: ${extra})`;
      }
      showMessage(
        msg,
        `Exit successful. Duration: ${out.result.duration_minutes} min. Fee: ${out.result.fee}${payNote}`,
        false
      );
      form.reset();
    } catch (err) {
      showMessage(msg, err.message, true);
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initLogout();
  initLogin();
  initDashboard();
  initVehicleEntry();
  initVehicleExit();
});
