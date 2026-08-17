const express = require("express");
const router = express.Router();
const bookingsStore = require("../data/bookings");
const stationsStore = require("../data/stations");
const { validateBookingPayload } = require("../middleware/validate");

// GET /api/bookings - list all bookings, optional filters
// Query params: status, stationId, userEmail
router.get("/", (req, res) => {
  let results = bookingsStore.getAll();
  const { status, stationId, userEmail } = req.query;

  if (status) {
    const term = String(status).toLowerCase();
    results = results.filter((b) => b.status.toLowerCase() === term);
  }
  if (stationId !== undefined) {
    const id = Number(stationId);
    results = results.filter((b) => b.stationId === id);
  }
  if (userEmail) {
    const term = String(userEmail).toLowerCase();
    results = results.filter((b) => b.userEmail.toLowerCase() === term);
  }

  // Attach a light station summary for convenient display on the frontend
  const enriched = results.map((b) => {
    const station = stationsStore.getById(b.stationId);
    return {
      ...b,
      station: station ? { id: station.id, name: station.name, city: station.city } : null
    };
  });

  res.status(200).json({ count: enriched.length, data: enriched });
});

// GET /api/bookings/:id - get single booking
router.get("/:id", (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: "Booking id must be a number." });
  }
  const booking = bookingsStore.getById(id);
  if (!booking) {
    return res.status(404).json({ error: `Booking with id ${id} not found.` });
  }
  const station = stationsStore.getById(booking.stationId);
  res.status(200).json({
    data: { ...booking, station: station ? { id: station.id, name: station.name, city: station.city, address: station.address } : null }
  });
});

// POST /api/bookings - create a new booking
router.post("/", (req, res) => {
  const errors = validateBookingPayload(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ error: "Validation failed.", details: errors });
  }

  const stationId = Number(req.body.stationId);
  const station = stationsStore.getById(stationId);
  if (!station) {
    return res.status(404).json({ error: `Station with id ${stationId} not found.` });
  }
  if (station.status !== "active") {
    return res.status(409).json({ error: `Station '${station.name}' is not currently active for bookings.` });
  }
  if (station.availableSlots <= 0) {
    return res.status(409).json({ error: `No available slots at '${station.name}' for booking.` });
  }
  if (!station.connectorTypes.some((c) => c.toLowerCase() === String(req.body.connectorType).toLowerCase())) {
    return res.status(400).json({
      error: `Connector type '${req.body.connectorType}' is not supported at this station.`,
      supportedConnectors: station.connectorTypes
    });
  }

  const body = req.body;
  const newBooking = bookingsStore.create({
    userName: body.userName.trim(),
    userPhone: body.userPhone.trim(),
    userEmail: body.userEmail.trim(),
    stationId,
    date: body.date,
    startTime: body.startTime,
    endTime: body.endTime,
    vehicleType: body.vehicleType.trim(),
    vehicleNumber: body.vehicleNumber.trim().toUpperCase(),
    connectorType: body.connectorType
  });

  stationsStore.adjustAvailability(stationId, -1);

  res.status(201).json({ message: "Booking created.", data: newBooking });
});

// PUT /api/bookings/:id - update a booking (e.g. reschedule date/time/vehicle info)
router.put("/:id", (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: "Booking id must be a number." });
  }
  const existing = bookingsStore.getById(id);
  if (!existing) {
    return res.status(404).json({ error: `Booking with id ${id} not found.` });
  }
  if (existing.status === "cancelled") {
    return res.status(409).json({ error: "Cannot update a cancelled booking." });
  }

  const errors = validateBookingPayload(req.body, { partial: true });
  if (errors.length > 0) {
    return res.status(400).json({ error: "Validation failed.", details: errors });
  }

  // Station switch is not allowed via update in this simplified flow
  if (req.body.stationId !== undefined && Number(req.body.stationId) !== existing.stationId) {
    return res.status(400).json({ error: "Changing the station of an existing booking is not supported. Cancel and create a new booking instead." });
  }

  const updated = bookingsStore.update(id, req.body);
  res.status(200).json({ message: "Booking updated.", data: updated });
});

// PATCH /api/bookings/:id/cancel - cancel a booking
router.patch("/:id/cancel", (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: "Booking id must be a number." });
  }
  const existing = bookingsStore.getById(id);
  if (!existing) {
    return res.status(404).json({ error: `Booking with id ${id} not found.` });
  }
  if (existing.status === "cancelled") {
    return res.status(409).json({ error: "Booking is already cancelled." });
  }

  const updated = bookingsStore.update(id, { status: "cancelled" });
  stationsStore.adjustAvailability(existing.stationId, 1);

  res.status(200).json({ message: "Booking cancelled.", data: updated });
});

// DELETE /api/bookings/:id - cancel/remove a booking
router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: "Booking id must be a number." });
  }
  const existing = bookingsStore.getById(id);
  if (!existing) {
    return res.status(404).json({ error: `Booking with id ${id} not found.` });
  }

  if (existing.status !== "cancelled") {
    stationsStore.adjustAvailability(existing.stationId, 1);
  }
  bookingsStore.remove(id);

  res.status(200).json({ message: `Booking ${id} deleted.` });
});

module.exports = router;
