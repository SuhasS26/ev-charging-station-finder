const express = require("express");
const router = express.Router();
const stationsStore = require("../data/stations");
const { validateStationPayload } = require("../middleware/validate");

// GET /api/stations - list all stations with optional search/filter
// Query params: search, city, chargingType, connectorType, status, minAvailable
router.get("/", (req, res) => {
  let results = stationsStore.getAll();
  const { search, city, chargingType, connectorType, status, minAvailable } = req.query;

  if (search) {
    const term = String(search).toLowerCase();
    results = results.filter(
      (s) =>
        s.name.toLowerCase().includes(term) ||
        s.city.toLowerCase().includes(term) ||
        s.address.toLowerCase().includes(term)
    );
  }

  if (city) {
    const term = String(city).toLowerCase();
    results = results.filter((s) => s.city.toLowerCase() === term);
  }

  if (chargingType) {
    const term = String(chargingType).toUpperCase();
    results = results.filter((s) => s.chargingTypes.map((c) => c.toUpperCase()).includes(term));
  }

  if (connectorType) {
    const term = String(connectorType).toLowerCase();
    results = results.filter((s) =>
      s.connectorTypes.some((c) => c.toLowerCase() === term)
    );
  }

  if (status) {
    const term = String(status).toLowerCase();
    results = results.filter((s) => s.status.toLowerCase() === term);
  }

  if (minAvailable !== undefined) {
    const min = Number(minAvailable);
    if (!Number.isNaN(min)) {
      results = results.filter((s) => s.availableSlots >= min);
    }
  }

  res.status(200).json({ count: results.length, data: results });
});

// GET /api/stations/:id - get single station
router.get("/:id", (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: "Station id must be a number." });
  }
  const station = stationsStore.getById(id);
  if (!station) {
    return res.status(404).json({ error: `Station with id ${id} not found.` });
  }
  res.status(200).json({ data: station });
});

// POST /api/stations - create a new station
router.post("/", (req, res) => {
  const errors = validateStationPayload(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ error: "Validation failed.", details: errors });
  }

  const body = req.body;
  const newStation = stationsStore.create({
    name: body.name.trim(),
    city: body.city.trim(),
    address: body.address.trim(),
    location: body.location || { lat: null, lng: null },
    chargingTypes: body.chargingTypes,
    connectorTypes: body.connectorTypes || [],
    powerOutputKW: body.powerOutputKW ?? null,
    totalSlots: Number(body.totalSlots),
    availableSlots:
      body.availableSlots !== undefined ? Number(body.availableSlots) : Number(body.totalSlots),
    pricePerUnit: body.pricePerUnit ?? null,
    operatingHours: body.operatingHours || { is24x7: true, open: null, close: null },
    contact: body.contact || {},
    amenities: body.amenities || [],
    rating: body.rating ?? null,
    status: body.status || "active"
  });

  res.status(201).json({ message: "Station created.", data: newStation });
});

// PUT /api/stations/:id - update a station
router.put("/:id", (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: "Station id must be a number." });
  }
  const existing = stationsStore.getById(id);
  if (!existing) {
    return res.status(404).json({ error: `Station with id ${id} not found.` });
  }

  const errors = validateStationPayload(req.body, { partial: true });
  if (errors.length > 0) {
    return res.status(400).json({ error: "Validation failed.", details: errors });
  }

  const updated = stationsStore.update(id, req.body);
  res.status(200).json({ message: "Station updated.", data: updated });
});

// DELETE /api/stations/:id - remove a station
router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: "Station id must be a number." });
  }
  const existing = stationsStore.getById(id);
  if (!existing) {
    return res.status(404).json({ error: `Station with id ${id} not found.` });
  }
  stationsStore.remove(id);
  res.status(200).json({ message: `Station ${id} deleted.` });
});

module.exports = router;
