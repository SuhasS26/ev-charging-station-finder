// Handles booking creation, listing, detail view, edit, and cancellation.

const BookingsView = (() => {
  const els = {};
  let currentStation = null;

  function cacheEls() {
    els.list = document.getElementById("bookingsList");
    els.empty = document.getElementById("bookingsEmpty");
    els.statusFilter = document.getElementById("bookingStatusFilter");
    els.refresh = document.getElementById("refreshBookings");
    els.form = document.getElementById("bookingForm");
    els.stationLabel = document.getElementById("bookingStationLabel");
    els.submitBtn = document.getElementById("bookingSubmitBtn");
    els.formError = document.getElementById("bookingFormError");
  }

  // ---------- Create booking ----------

  function openBookingForm(station) {
    currentStation = station;
    els.form.reset();
    clearErrors();
    document.getElementById("bf_stationId").value = station.id;
    els.stationLabel.textContent = `${station.name} · ${station.city}`;

    const connectorSelect = document.getElementById("bf_connectorType");
    connectorSelect.innerHTML = `<option value="">Select…</option>` +
      station.connectorTypes.map((c) => `<option value="${c}">${c}</option>`).join("");

    // Prevent picking a past date in the native picker
    const today = new Date().toISOString().slice(0, 10);
    document.getElementById("bf_date").min = today;

    ModalManager.open("bookingModal");
  }

  function clearErrors() {
    document.querySelectorAll(".field-error").forEach((el) => (el.textContent = ""));
    document.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
    els.formError.textContent = "";
  }

  function setFieldError(id, message) {
    const input = document.getElementById(id);
    const errEl = document.getElementById(`err_${id.replace("bf_", "")}`);
    if (input) input.classList.add("is-invalid");
    if (errEl) errEl.textContent = message;
  }

  function validateForm(data) {
    const errors = {};
    if (!data.userName.trim()) errors.userName = "Full name is required.";
    if (!/^[+0-9 \-()]{7,15}$/.test(data.userPhone.trim())) {
      errors.userPhone = "Enter a valid phone number.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.userEmail.trim())) {
      errors.userEmail = "Enter a valid email address.";
    }
    if (!data.date) errors.date = "Select a date.";
    if (!data.startTime) errors.startTime = "Select a start time.";
    if (!data.endTime) errors.endTime = "Select an end time.";
    if (data.startTime && data.endTime && data.endTime <= data.startTime) {
      errors.endTime = "End time must be after start time.";
    }
    if (data.date && data.startTime) {
      const chosen = new Date(`${data.date}T${data.startTime}:00`);
      if (chosen.getTime() < Date.now()) {
        errors.date = "Date/time cannot be in the past.";
      }
    }
    if (!data.vehicleType) errors.vehicleType = "Select a vehicle type.";
    if (!data.vehicleNumber.trim()) errors.vehicleNumber = "Vehicle number is required.";
    if (!data.connectorType) errors.connectorType = "Select a connector type.";
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    clearErrors();

    const data = {
      stationId: Number(document.getElementById("bf_stationId").value),
      userName: document.getElementById("bf_userName").value,
      userPhone: document.getElementById("bf_userPhone").value,
      userEmail: document.getElementById("bf_userEmail").value,
      date: document.getElementById("bf_date").value,
      startTime: document.getElementById("bf_startTime").value,
      endTime: document.getElementById("bf_endTime").value,
      vehicleType: document.getElementById("bf_vehicleType").value,
      vehicleNumber: document.getElementById("bf_vehicleNumber").value,
      connectorType: document.getElementById("bf_connectorType").value
    };

    const errors = validateForm(data);
    if (Object.keys(errors).length > 0) {
      for (const [field, message] of Object.entries(errors)) {
        setFieldError(`bf_${field}`, message);
      }
      els.formError.textContent = "Please fix the highlighted fields.";
      return;
    }

    els.submitBtn.disabled = true;
    els.submitBtn.textContent = "Booking…";
    try {
      await Api.createBooking(data);
      ModalManager.close("bookingModal");
      Toast.show("Booking confirmed!");
      StationsView.reload();
      TabManager.switchTo("bookings");
      loadBookings();
    } catch (err) {
      if (err.details && err.details.length) {
        els.formError.textContent = err.details.join(" ");
      } else {
        els.formError.textContent = err.message || "Could not create booking.";
      }
    } finally {
      els.submitBtn.disabled = false;
      els.submitBtn.textContent = "Confirm booking";
    }
  }

  // ---------- List bookings ----------

  async function loadBookings() {
    els.list.innerHTML = "";
    try {
      const query = { status: els.statusFilter.value };
      const res = await Api.getBookings(query);
      renderList(res.data);
    } catch (err) {
      Toast.show(err.message || "Could not load bookings.", true);
    }
  }

  function renderList(bookings) {
    els.list.innerHTML = "";
    if (bookings.length === 0) {
      els.empty.classList.remove("hidden");
      return;
    }
    els.empty.classList.add("hidden");

    const sorted = [...bookings].sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
    for (const b of sorted) {
      els.list.appendChild(renderRow(b));
    }
  }

  function renderRow(b) {
    const row = document.createElement("div");
    row.className = "booking-row";
    const esc = StationsView.escapeHtml;
    const badgeClass = b.status === "confirmed" ? "badge--confirmed" : "badge--cancelled";

    row.innerHTML = `
      <div class="booking-row__main">
        <div class="booking-row__station">${esc(b.station ? b.station.name : "Unknown station")}</div>
        <div class="booking-row__meta">${esc(b.vehicleType)} · ${esc(b.vehicleNumber)} · ${esc(b.connectorType)}</div>
      </div>
      <div class="booking-row__datetime">${esc(b.date)}<br/>${esc(b.startTime)}–${esc(b.endTime)}</div>
      <span class="badge ${badgeClass}">${esc(b.status)}</span>
      <div class="booking-row__actions">
        <button class="btn btn--ghost btn--small" data-action="view" data-id="${b.id}">View</button>
      </div>
    `;

    row.querySelector('[data-action="view"]').addEventListener("click", () => openBookingDetail(b.id));
    return row;
  }

  // ---------- Booking detail / edit / cancel ----------

  async function openBookingDetail(id) {
    try {
      const res = await Api.getBooking(id);
      renderDetail(res.data);
      ModalManager.open("bookingDetailModal");
    } catch (err) {
      Toast.show(err.message || "Could not load booking.", true);
    }
  }

  function renderDetail(b, editing = false) {
    const body = document.getElementById("bookingDetailBody");
    const esc = StationsView.escapeHtml;
    const badgeClass = b.status === "confirmed" ? "badge--confirmed" : "badge--cancelled";
    const isConfirmed = b.status === "confirmed";
    const today = new Date().toISOString().slice(0, 10);

    if (!editing) {
      body.innerHTML = `
        <div class="detail-header">
          <h2 id="bookingDetailTitle">${esc(b.station ? b.station.name : "Booking")}</h2>
          <span class="badge ${badgeClass}">${esc(b.status)}</span>
        </div>
        <div class="detail-address">${esc(b.station ? b.station.address : "")}</div>

        <div class="detail-grid">
          <div class="detail-item"><div class="detail-item__label">Date</div><div class="detail-item__value">${esc(b.date)}</div></div>
          <div class="detail-item"><div class="detail-item__label">Time</div><div class="detail-item__value">${esc(b.startTime)}–${esc(b.endTime)}</div></div>
          <div class="detail-item"><div class="detail-item__label">Vehicle</div><div class="detail-item__value">${esc(b.vehicleType)} · ${esc(b.vehicleNumber)}</div></div>
          <div class="detail-item"><div class="detail-item__label">Connector</div><div class="detail-item__value">${esc(b.connectorType)}</div></div>
          <div class="detail-item"><div class="detail-item__label">Booked by</div><div class="detail-item__value" style="font-size:0.85rem;">${esc(b.userName)}<br/>${esc(b.userPhone)}<br/>${esc(b.userEmail)}</div></div>
          <div class="detail-item"><div class="detail-item__label">Booking ID</div><div class="detail-item__value">#${b.id}</div></div>
        </div>

        <div class="detail-actions">
          <button class="btn btn--ghost" data-close="bookingDetailModal">Close</button>
          ${isConfirmed ? `<button class="btn btn--ghost" id="editBookingBtn">Reschedule</button>` : ""}
          ${isConfirmed ? `<button class="btn btn--danger" id="cancelBookingBtn">Cancel booking</button>` : ""}
        </div>
      `;

      document.getElementById("editBookingBtn")?.addEventListener("click", () => renderDetail(b, true));
      document.getElementById("cancelBookingBtn")?.addEventListener("click", () => confirmCancel(b));
    } else {
      body.innerHTML = `
        <h2 id="bookingDetailTitle">Reschedule booking</h2>
        <p class="modal__subtitle">${esc(b.station ? b.station.name : "")}</p>
        <form id="editBookingForm" novalidate>
          <div class="form-row">
            <div class="field">
              <label for="ef_date">Date *</label>
              <input id="ef_date" type="date" value="${b.date}" min="${today}" required />
              <span class="field-error" id="eerr_date"></span>
            </div>
            <div class="field">
              <label for="ef_startTime">Start time *</label>
              <input id="ef_startTime" type="time" value="${b.startTime}" required />
              <span class="field-error" id="eerr_startTime"></span>
            </div>
            <div class="field">
              <label for="ef_endTime">End time *</label>
              <input id="ef_endTime" type="time" value="${b.endTime}" required />
              <span class="field-error" id="eerr_endTime"></span>
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="ef_vehicleNumber">Vehicle number *</label>
              <input id="ef_vehicleNumber" type="text" value="${esc(b.vehicleNumber)}" required />
              <span class="field-error" id="eerr_vehicleNumber"></span>
            </div>
          </div>
          <div class="form-actions">
            <span class="form-error" id="editFormError"></span>
            <button type="button" class="btn btn--ghost" id="cancelEditBtn">Back</button>
            <button type="submit" class="btn btn--primary">Save changes</button>
          </div>
        </form>
      `;

      document.getElementById("cancelEditBtn").addEventListener("click", () => renderDetail(b, false));
      document.getElementById("editBookingForm").addEventListener("submit", (e) => handleEditSubmit(e, b));
    }
  }

  async function handleEditSubmit(e, b) {
    e.preventDefault();
    const date = document.getElementById("ef_date").value;
    const startTime = document.getElementById("ef_startTime").value;
    const endTime = document.getElementById("ef_endTime").value;
    const vehicleNumber = document.getElementById("ef_vehicleNumber").value;
    const errorEl = document.getElementById("editFormError");

    if (endTime <= startTime) {
      errorEl.textContent = "End time must be after start time.";
      return;
    }
    const chosen = new Date(`${date}T${startTime}:00`);
    if (chosen.getTime() < Date.now()) {
      errorEl.textContent = "Date/time cannot be in the past.";
      return;
    }
    if (!vehicleNumber.trim()) {
      errorEl.textContent = "Vehicle number is required.";
      return;
    }

    try {
      const res = await Api.updateBooking(b.id, { date, startTime, endTime, vehicleNumber });
      Toast.show("Booking updated.");
      const full = await Api.getBooking(b.id);
      renderDetail(full.data, false);
      loadBookings();
    } catch (err) {
      errorEl.textContent = (err.details && err.details.join(" ")) || err.message || "Could not update booking.";
    }
  }

  function confirmCancel(b) {
    const body = document.getElementById("bookingDetailBody");
    const esc = StationsView.escapeHtml;
    body.innerHTML += `
      <div class="panel" style="margin-top:16px; border-color:var(--danger);">
        <p style="margin:0 0 12px;">Cancel this booking at <strong>${esc(b.station ? b.station.name : "")}</strong> on ${esc(b.date)}? This will free up the slot for other users.</p>
        <div class="detail-actions">
          <button class="btn btn--ghost" id="keepBookingBtn">Keep booking</button>
          <button class="btn btn--danger" id="confirmCancelBtn">Yes, cancel it</button>
        </div>
      </div>
    `;
    document.getElementById("keepBookingBtn").addEventListener("click", () => renderDetail(b, false));
    document.getElementById("confirmCancelBtn").addEventListener("click", async () => {
      try {
        await Api.cancelBooking(b.id);
        Toast.show("Booking cancelled.");
        ModalManager.close("bookingDetailModal");
        StationsView.reload();
        loadBookings();
      } catch (err) {
        Toast.show(err.message || "Could not cancel booking.", true);
      }
    });
  }

  function attachEvents() {
    els.form.addEventListener("submit", handleSubmit);
    els.statusFilter.addEventListener("change", loadBookings);
    els.refresh.addEventListener("click", loadBookings);
  }

  function init() {
    cacheEls();
    attachEvents();
  }

  return { init, openBookingForm, loadBookings };
})();
