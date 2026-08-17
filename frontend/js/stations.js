// Handles the "Find Stations" view: listing, search/filter, detail modal.

const StationsView = (() => {
  let allStations = [];
  let debounceTimer = null;

  const els = {};

  function cacheEls() {
    els.grid = document.getElementById("stationsGrid");
    els.empty = document.getElementById("stationsEmpty");
    els.count = document.getElementById("resultsCount");
    els.search = document.getElementById("searchInput");
    els.city = document.getElementById("cityFilter");
    els.type = document.getElementById("typeFilter");
    els.connector = document.getElementById("connectorFilter");
    els.availableOnly = document.getElementById("availableOnly");
    els.clear = document.getElementById("clearFilters");
  }

  function buildQuery() {
    return {
      search: els.search.value.trim(),
      city: els.city.value,
      chargingType: els.type.value,
      connectorType: els.connector.value,
      minAvailable: els.availableOnly.checked ? 1 : undefined
    };
  }

  async function load() {
    els.count.textContent = "Loading stations…";
    try {
      const query = buildQuery();
      const res = await Api.getStations(query);
      allStations = res.data;
      populateCityFilterOnce();
      render(allStations);
    } catch (err) {
      els.count.textContent = "Could not load stations.";
      Toast.show(err.message || "Failed to load stations.", true);
    }
  }

  let cityFilterPopulated = false;
  function populateCityFilterOnce() {
    if (cityFilterPopulated) return;
    // Populate from an unfiltered snapshot so the dropdown always has all cities.
    Api.getStations({}).then((res) => {
      const cities = [...new Set(res.data.map((s) => s.city))].sort();
      for (const city of cities) {
        const opt = document.createElement("option");
        opt.value = city;
        opt.textContent = city;
        els.city.appendChild(opt);
      }
    });
    cityFilterPopulated = true;
  }

  function render(stations) {
    els.grid.innerHTML = "";
    if (stations.length === 0) {
      els.empty.classList.remove("hidden");
      els.count.textContent = "0 stations found";
      return;
    }
    els.empty.classList.add("hidden");
    els.count.textContent = `${stations.length} station${stations.length === 1 ? "" : "s"} found`;

    for (const station of stations) {
      els.grid.appendChild(renderCard(station));
    }
  }

  function gaugeHtml(available, total) {
    const cells = [];
    const ratio = total > 0 ? available / total : 0;
    const level = available === 0 ? "empty" : ratio <= 0.3 ? "low" : "";
    for (let i = 0; i < total; i++) {
      const filled = i < available;
      cells.push(
        `<span class="charge-gauge__cell ${filled ? `is-filled ${level}` : ""}"></span>`
      );
    }
    return `
      <div class="charge-gauge">
        <div class="charge-gauge__cells">${cells.join("")}</div>
        <span class="charge-gauge__label">${available}/${total} free</span>
      </div>
    `;
  }

  function renderCard(station) {
    const card = document.createElement("article");
    card.className = "station-card";
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `View details for ${station.name}`);

    const statusBadge =
      station.status === "active"
        ? `<span class="badge badge--active">Active</span>`
        : `<span class="badge badge--maintenance">Maintenance</span>`;

    const chargeChips = station.chargingTypes
      .map((t) => `<span class="chip chip--${t.toLowerCase()}">${t}</span>`)
      .join("");

    card.innerHTML = `
      <div class="station-card__top">
        <div>
          <div class="station-card__name">${escapeHtml(station.name)}</div>
          <div class="station-card__city">${escapeHtml(station.city)}</div>
        </div>
        ${statusBadge}
      </div>
      <div class="chip-row">${chargeChips}</div>
      <div class="station-card__address">${escapeHtml(station.address)}</div>
      <div class="station-card__price">₹${station.pricePerUnit ?? "—"} / kWh · ${station.powerOutputKW ?? "—"} kW</div>
      ${gaugeHtml(station.availableSlots, station.totalSlots)}
    `;

    card.addEventListener("click", () => openStationDetail(station.id));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openStationDetail(station.id);
      }
    });

    return card;
  }

  async function openStationDetail(id) {
    try {
      const res = await Api.getStation(id);
      const s = res.data;
      const body = document.getElementById("stationModalBody");

      const hoursText = s.operatingHours.is24x7
        ? "Open 24 hours"
        : `${s.operatingHours.open || "—"} – ${s.operatingHours.close || "—"}`;

      body.innerHTML = `
        <div class="detail-header">
          <h2 id="stationModalTitle">${escapeHtml(s.name)}</h2>
          ${s.status === "active" ? `<span class="badge badge--active">Active</span>` : `<span class="badge badge--maintenance">Maintenance</span>`}
        </div>
        <div class="detail-address">${escapeHtml(s.address)}</div>

        ${gaugeHtml(s.availableSlots, s.totalSlots)}

        <div class="detail-grid" style="margin-top:16px;">
          <div class="detail-item">
            <div class="detail-item__label">Charging type</div>
            <div class="detail-item__value">${s.chargingTypes.join(", ")}</div>
          </div>
          <div class="detail-item">
            <div class="detail-item__label">Connectors</div>
            <div class="detail-item__value">${s.connectorTypes.join(", ") || "—"}</div>
          </div>
          <div class="detail-item">
            <div class="detail-item__label">Power output</div>
            <div class="detail-item__value">${s.powerOutputKW ?? "—"} kW</div>
          </div>
          <div class="detail-item">
            <div class="detail-item__label">Price</div>
            <div class="detail-item__value">₹${s.pricePerUnit ?? "—"} / kWh</div>
          </div>
          <div class="detail-item">
            <div class="detail-item__label">Operating hours</div>
            <div class="detail-item__value">${hoursText}</div>
          </div>
          <div class="detail-item">
            <div class="detail-item__label">Contact</div>
            <div class="detail-item__value" style="font-size:0.85rem;">
              ${s.contact?.phone ? escapeHtml(s.contact.phone) : "—"}<br/>
              ${s.contact?.email ? escapeHtml(s.contact.email) : ""}
            </div>
          </div>
        </div>

        ${s.amenities?.length ? `<div class="detail-amenities">${s.amenities.map((a) => `<span class="chip">${escapeHtml(a)}</span>`).join("")}</div>` : ""}

        <div class="detail-actions">
          <button class="btn btn--ghost" data-close="stationModal">Close</button>
          <button class="btn btn--primary" id="bookNowBtn" ${s.status !== "active" || s.availableSlots <= 0 ? "disabled" : ""}>
            ${s.status !== "active" ? "Station unavailable" : s.availableSlots <= 0 ? "No slots available" : "Book this station"}
          </button>
        </div>
      `;

      document.getElementById("bookNowBtn")?.addEventListener("click", () => {
        ModalManager.close("stationModal");
        BookingsView.openBookingForm(s);
      });

      ModalManager.open("stationModal");
    } catch (err) {
      Toast.show(err.message || "Could not load station details.", true);
    }
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function attachEvents() {
    els.search.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(load, 300);
    });
    els.city.addEventListener("change", load);
    els.type.addEventListener("change", load);
    els.connector.addEventListener("change", load);
    els.availableOnly.addEventListener("change", load);
    els.clear.addEventListener("click", () => {
      els.search.value = "";
      els.city.value = "";
      els.type.value = "";
      els.connector.value = "";
      els.availableOnly.checked = false;
      load();
    });
  }

  function init() {
    cacheEls();
    attachEvents();
    load();
  }

  return { init, reload: load, escapeHtml, gaugeHtml };
})();
