// Small reusable validation helpers.

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/; // HH:MM 24hr
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/; // YYYY-MM-DD
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isNonEmptyString(v) {
  return typeof v === "string" && v.trim().length > 0;
}

function isValidDate(v) {
  if (!isNonEmptyString(v) || !DATE_RE.test(v)) return false;
  const d = new Date(v + "T00:00:00");
  return !Number.isNaN(d.getTime());
}

function isPastDate(dateStr, timeStr) {
  const d = new Date(`${dateStr}T${timeStr || "00:00"}:00`);
  const now = new Date();
  return d.getTime() < now.getTime();
}

function isValidTime(v) {
  return isNonEmptyString(v) && TIME_RE.test(v);
}

function isValidEmail(v) {
  return isNonEmptyString(v) && EMAIL_RE.test(v);
}

function validateBookingPayload(body, { partial = false } = {}) {
  const errors = [];
  const required = [
    "userName",
    "userPhone",
    "userEmail",
    "stationId",
    "date",
    "startTime",
    "endTime",
    "vehicleType",
    "vehicleNumber",
    "connectorType"
  ];

  if (!partial) {
    for (const field of required) {
      if (body[field] === undefined || body[field] === null || body[field] === "") {
        errors.push(`'${field}' is required.`);
      }
    }
  }

  if (body.userName !== undefined && !isNonEmptyString(body.userName)) {
    errors.push("'userName' must be a non-empty string.");
  }
  if (body.userPhone !== undefined && !isNonEmptyString(body.userPhone)) {
    errors.push("'userPhone' must be a non-empty string.");
  }
  if (body.userEmail !== undefined && !isValidEmail(body.userEmail)) {
    errors.push("'userEmail' must be a valid email address.");
  }
  if (body.stationId !== undefined && (Number.isNaN(Number(body.stationId)))) {
    errors.push("'stationId' must be a number.");
  }
  if (body.date !== undefined && !isValidDate(body.date)) {
    errors.push("'date' must be a valid date in YYYY-MM-DD format.");
  }
  if (body.startTime !== undefined && !isValidTime(body.startTime)) {
    errors.push("'startTime' must be in HH:MM 24-hour format.");
  }
  if (body.endTime !== undefined && !isValidTime(body.endTime)) {
    errors.push("'endTime' must be in HH:MM 24-hour format.");
  }
  if (
    body.startTime !== undefined &&
    body.endTime !== undefined &&
    isValidTime(body.startTime) &&
    isValidTime(body.endTime) &&
    body.endTime <= body.startTime
  ) {
    errors.push("'endTime' must be later than 'startTime'.");
  }
  if (body.vehicleType !== undefined && !isNonEmptyString(body.vehicleType)) {
    errors.push("'vehicleType' must be a non-empty string.");
  }
  if (body.vehicleNumber !== undefined && !isNonEmptyString(body.vehicleNumber)) {
    errors.push("'vehicleNumber' must be a non-empty string.");
  }
  if (body.connectorType !== undefined && !isNonEmptyString(body.connectorType)) {
    errors.push("'connectorType' must be a non-empty string.");
  }
  if (
    body.date !== undefined &&
    body.startTime !== undefined &&
    isValidDate(body.date) &&
    isValidTime(body.startTime) &&
    isPastDate(body.date, body.startTime)
  ) {
    errors.push("Booking date/time cannot be in the past.");
  }

  return errors;
}

function validateStationPayload(body, { partial = false } = {}) {
  const errors = [];
  const required = ["name", "city", "address", "chargingTypes", "totalSlots"];

  if (!partial) {
    for (const field of required) {
      if (body[field] === undefined || body[field] === null || body[field] === "") {
        errors.push(`'${field}' is required.`);
      }
    }
  }

  if (body.name !== undefined && !isNonEmptyString(body.name)) {
    errors.push("'name' must be a non-empty string.");
  }
  if (body.city !== undefined && !isNonEmptyString(body.city)) {
    errors.push("'city' must be a non-empty string.");
  }
  if (body.address !== undefined && !isNonEmptyString(body.address)) {
    errors.push("'address' must be a non-empty string.");
  }
  if (body.chargingTypes !== undefined && !Array.isArray(body.chargingTypes)) {
    errors.push("'chargingTypes' must be an array.");
  }
  if (
    body.totalSlots !== undefined &&
    (Number.isNaN(Number(body.totalSlots)) || Number(body.totalSlots) < 0)
  ) {
    errors.push("'totalSlots' must be a non-negative number.");
  }
  if (
    body.availableSlots !== undefined &&
    (Number.isNaN(Number(body.availableSlots)) || Number(body.availableSlots) < 0)
  ) {
    errors.push("'availableSlots' must be a non-negative number.");
  }

  return errors;
}

module.exports = {
  validateBookingPayload,
  validateStationPayload,
  isNonEmptyString,
  isValidDate,
  isValidTime,
  isValidEmail
};
