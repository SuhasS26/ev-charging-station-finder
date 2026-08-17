// App-wide helpers: tab switching, modal open/close, toast notifications, init.

const TabManager = (() => {
  function switchTo(name) {
    document.querySelectorAll(".tab").forEach((btn) => {
      const active = btn.dataset.tab === name;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".view").forEach((view) => {
      view.classList.toggle("is-active", view.id === `view-${name}`);
    });
    if (name === "bookings") {
      BookingsView.loadBookings();
    }
  }

  function init() {
    document.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => switchTo(btn.dataset.tab));
    });
  }

  return { init, switchTo };
})();

const ModalManager = (() => {
  function open(id) {
    document.getElementById(id).classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }
  function close(id) {
    document.getElementById(id).classList.add("hidden");
    document.body.style.overflow = "";
  }
  function init() {
    document.querySelectorAll("[data-close]").forEach((el) => {
      el.addEventListener("click", () => close(el.dataset.close));
    });
    document.querySelectorAll(".modal-overlay").forEach((overlay) => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) close(overlay.id);
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-overlay:not(.hidden)").forEach((o) => close(o.id));
      }
    });
  }
  return { init, open, close };
})();

const Toast = (() => {
  let timer = null;
  function show(message, isError = false) {
    const el = document.getElementById("toast");
    el.textContent = message;
    el.classList.toggle("toast--error", isError);
    el.classList.remove("hidden");
    clearTimeout(timer);
    timer = setTimeout(() => el.classList.add("hidden"), 3200);
  }
  return { show };
})();

document.addEventListener("DOMContentLoaded", () => {
  TabManager.init();
  ModalManager.init();
  StationsView.init();
  BookingsView.init();
});
