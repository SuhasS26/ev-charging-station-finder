const express = require("express");
const cors = require("cors");
const path = require("path");

const stationsRouter = require("./routes/stations");
const bookingsRouter = require("./routes/bookings");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Serve the static frontend (so the whole app can run from one server)
app.use(express.static(path.join(__dirname, "..", "frontend")));

// API routes
app.use("/api/stations", stationsRouter);
app.use("/api/bookings", bookingsRouter);

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "EV Charging API is running." });
});

// Fallback for unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({ error: "API route not found." });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Something went wrong on the server." });
});

app.listen(PORT, () => {
  console.log(`EV Charging API server running at http://localhost:${PORT}`);
});
