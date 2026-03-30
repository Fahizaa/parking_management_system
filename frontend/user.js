// User portal script:
// - user login (separate cookie)
// - list compatible slots by size
// - create pending session with fee calculation
// - simulated payment to occupy slot

async function apiUser(path, options) {
  const res = await fetch("/api/user" + path, {
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || ("Request failed: " + res.status));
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

function vehicleTypeToSize(vehicleType) {
  const t = String(vehicleType || "").trim().toLowerCase();
  if (t === "bike") return "S";
  if (t === "car") return "M";
  if (t === "suv") return "L";
  if (t === "truck") return "L";
  return "M";
}

function renderSlots(container, slots, selectedSlotId, onSelect) {
  container.innerHTML = "";
  if (!slots || slots.length === 0) {
    const div = document.createElement("div");
    div.className = "alert";
    div.textContent = "No compatible available slots right now.";
    container.appendChild(div);
    return;
  }
  for (const s of slots) {
    const div = document.createElement("div");
    div.className = "slot free" + (Number(s.slot_id) === Number(selectedSlotId) ? " selected" : "");
    const size = s.size ? String(s.size).toUpperCase() : "M";
    div.innerHTML = `<div class="num">Slot ${s.slot_id} <span class="muted">(${size})</span></div><div class="st">available</div>`;
    div.addEventListener("click", () => onSelect(Number(s.slot_id)));
    container.appendChild(div);
  }
}

async function initUserLogin() {
  const form = $("userLoginForm");
  if (!form) return;
  const msg = $("msg");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    showMessage(msg, "", false);
    const username = $("username").value.trim();
    const password = $("password").value;
    try {
      await apiUser("/login", { method: "POST", body: JSON.stringify({ username, password }) });
      location.href = "/user-dashboard.html";
    } catch (err) {
      showMessage(msg, err.message, true);
    }
  });
}

async function initUserDashboard() {
  const bookingForm = $("bookingForm");
  if (!bookingForm) return;

  const msg = $("msg");
  const slotsEl = $("slots");
  const vehicleTypeEl = $("vehicle_type");
  const refreshBtn = $("refreshSlotsBtn");
  const selectedSlotEl = $("selectedSlot");
  const amountDueEl = $("amountDue");
  const payBtn = $("payBtn");

  let selectedSlotId = null;
  let pendingVehicleId = null;

  function updateSelectedSlotUI(slotId) {
    selectedSlotId = slotId || null;
    selectedSlotEl.textContent = selectedSlotId ? ("Slot " + selectedSlotId) : "Auto-assign";
  }

  function resetPaymentState() {
    // If user changes details/slot, require recalculation/payment again.
    pendingVehicleId = null;
    amountDueEl.textContent = "-";
    payBtn.disabled = true;
  }

  async function loadSlots() {
    showMessage(msg, "", false);
    const size = vehicleTypeToSize(vehicleTypeEl.value);
    try {
      const out = await apiUser("/slots?vehicle_size=" + encodeURIComponent(size), { method: "GET" });
      renderSlots(slotsEl, out.slots, selectedSlotId, (id) => {
        updateSelectedSlotUI(id);
        resetPaymentState();
      });
    } catch (err) {
      // Not logged in -> redirect to user login.
      if (String(err.message || "").toLowerCase().includes("not logged in")) {
        location.href = "/user-login.html";
        return;
      }
      showMessage(msg, err.message, true);
    }
  }

  vehicleTypeEl.addEventListener("change", async () => {
    updateSelectedSlotUI(null);
    resetPaymentState();
    await loadSlots();
  });

  refreshBtn.addEventListener("click", async () => {
    await loadSlots();
  });

  bookingForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    showMessage(msg, "", false);

    const vehicle_number = $("vehicle_number").value.trim();
    const driver_name = $("driver_name").value.trim();
    const vehicle_type = vehicleTypeEl.value;
    const expected_hours = Number($("expected_hours").value || 0);

    try {
      const out = await apiUser("/create-session", {
        method: "POST",
        body: JSON.stringify({
          vehicle_number,
          driver_name,
          vehicle_type,
          expected_hours,
          slot_id: selectedSlotId
        })
      });
      pendingVehicleId = out.session.vehicle_id;
      updateSelectedSlotUI(out.session.slot_id);
      amountDueEl.textContent = String(out.session.amount_due);
      payBtn.disabled = false;
      showMessage(msg, "Session created. Click Pay Now to confirm entry.", false);
      await loadSlots();
    } catch (err) {
      showMessage(msg, err.message, true);
      await loadSlots();
    }
  });

  payBtn.addEventListener("click", async () => {
    if (!pendingVehicleId) return;
    showMessage(msg, "", false);
    try {
      const out = await apiUser("/pay", {
        method: "POST",
        body: JSON.stringify({ vehicle_id: pendingVehicleId })
      });
      showMessage(msg, `Payment successful. Slot ${out.paid.slot_id} occupied. Amount paid: ${out.paid.amount_paid}`, false);
      pendingVehicleId = null;
      payBtn.disabled = true;
      await loadSlots();
    } catch (err) {
      showMessage(msg, err.message, true);
      await loadSlots();
    }
  });

  // Initial load
  updateSelectedSlotUI(null);
  resetPaymentState();
  await loadSlots();
}

async function initUserLogout() {
  const btn = $("userLogoutBtn");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    try {
      await apiUser("/logout", { method: "POST" });
    } finally {
      location.href = "/user-login.html";
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initUserLogin();
  initUserLogout();
  initUserDashboard();
});
