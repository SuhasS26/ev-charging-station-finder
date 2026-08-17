// Thin wrapper around fetch() for talking to the EV Charging backend API.

const API_BASE = "/api";

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });

  let body = null;
  try {
    body = await res.json();
  } catch (e) {
    body = null;
  }

  if (!res.ok) {
    const error = new Error((body && body.error) || `Request failed with status ${res.status}`);
    error.status = res.status;
    error.details = body && body.details;
    throw error;
  }

  return body;
}

const Api = {
  // Stations
  getStations: (query = {}) => {
    const params = new URLSearchParams(
      Object.fromEntries(Object.entries(query).filter(([, v]) => v !== "" && v !== undefined && v !== null && v !== false))
    );
    const qs = params.toString();
    return apiRequest(`/stations${qs ? `?${qs}` : ""}`);
  },
  getStation: (id) => apiRequest(`/stations/${id}`),

  // Bookings
  getBookings: (query = {}) => {
    const params = new URLSearchParams(
      Object.fromEntries(Object.entries(query).filter(([, v]) => v !== "" && v !== undefined && v !== null))
    );
    const qs = params.toString();
    return apiRequest(`/bookings${qs ? `?${qs}` : ""}`);
  },
  getBooking: (id) => apiRequest(`/bookings/${id}`),
  createBooking: (payload) =>
    apiRequest(`/bookings`, { method: "POST", body: JSON.stringify(payload) }),
  updateBooking: (id, payload) =>
    apiRequest(`/bookings/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  cancelBooking: (id) => apiRequest(`/bookings/${id}/cancel`, { method: "PATCH" })
};
