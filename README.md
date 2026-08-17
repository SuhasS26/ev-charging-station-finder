# VoltPoint — EV Charging Station Finder & Booking

A full-stack web app that lets EV drivers discover nearby charging stations, filter and
inspect them, and create/manage charging bookings. Built with **Node.js + Express** on the
backend (in-memory data store) and **vanilla HTML/CSS/JavaScript** on the frontend.

---

## 1. Project structure

```
ev-charging-app/
├── backend/
│   ├── server.js                 # Express app entry point (also serves the frontend)
│   ├── package.json
│   ├── data/
│   │   ├── stations.js           # In-memory station "table" + CRUD helpers
│   │   └── bookings.js           # In-memory booking "table" + CRUD helpers
│   ├── middleware/
│   │   └── validate.js           # Reusable request-body validators
│   └── routes/
│       ├── stations.js           # /api/stations endpoints
│       └── bookings.js           # /api/bookings endpoints
├── frontend/
│   ├── index.html                # Single-page app shell (Stations / Bookings tabs)
│   ├── css/
│   │   └── style.css             # Layout, flexbox, responsive rules, design tokens
│   └── js/
│       ├── api.js                # fetch() wrapper for the backend API
│       ├── stations.js           # Station list, search/filter, station detail modal
│       ├── bookings.js           # Booking form, booking list, detail/edit/cancel
│       └── app.js                # Tabs, modal manager, toast notifications, init
└── README.md
```

No database is used — per the assessment brief, station and booking data live in plain
in-memory JavaScript arrays inside `backend/data/`. Data resets whenever the server restarts.

---

## 2. Setup instructions

### Prerequisites
- Node.js v18+ and npm

### Run it

```bash
cd ev-charging-app/backend
npm install
npm start
```

The server starts at **http://localhost:5000** and also serves the frontend directly
(`express.static`), so opening `http://localhost:5000` in a browser gives you the full
working app — no separate frontend server needed.

To run frontend-only against the same API from a different static server (optional), just
serve the `frontend/` folder from anywhere and it will call `http://<host>/api/...` relative
to wherever it's hosted — if you host the frontend elsewhere, update `API_BASE` in
`frontend/js/api.js` to point at `http://localhost:5000/api`.

### Environment
- `PORT` — optional, defaults to `5000`.

---

## 3. API reference

Base URL: `/api`

### Stations

| Method | Endpoint             | Description                                             |
|--------|-----------------------|-----------------------------------------------------------|
| GET    | `/stations`           | List stations. Supports `search`, `city`, `chargingType`, `connectorType`, `status`, `minAvailable` query params |
| GET    | `/stations/:id`       | Get one station                                          |
| POST   | `/stations`            | Create a station                                          |
| PUT    | `/stations/:id`        | Update a station                                          |
| DELETE | `/stations/:id`        | Delete a station                                          |

### Bookings

| Method | Endpoint                    | Description                                            |
|--------|------------------------------|----------------------------------------------------------|
| GET    | `/bookings`                  | List bookings. Supports `status`, `stationId`, `userEmail` query params |
| GET    | `/bookings/:id`               | Get one booking (includes basic station info)          |
| POST   | `/bookings`                    | Create a booking (validates station exists, is active, has a free slot, and supports the requested connector; decrements station availability) |
| PUT    | `/bookings/:id`                | Update a booking (date/time/vehicle info); blocked once cancelled |
| PATCH  | `/bookings/:id/cancel`         | Cancel a booking (frees up the station slot again)      |
| DELETE | `/bookings/:id`                | Remove a booking record entirely                         |

All endpoints return JSON. Invalid input returns **400** with a `details` array of specific
validation messages. Missing records return **404**. Conflicting actions (e.g. booking a full
station) return **409**. Unexpected errors return **500**.

### Example requests

```bash
# Search + filter stations
curl "http://localhost:5000/api/stations?search=mysuru&chargingType=DC"

# Create a booking
curl -X POST http://localhost:5000/api/bookings \
  -H "Content-Type: application/json" \
  -d '{
    "userName": "Rahul Sharma",
    "userPhone": "+91-9876543210",
    "userEmail": "rahul@example.com",
    "stationId": 1,
    "date": "2026-09-01",
    "startTime": "10:00",
    "endTime": "11:00",
    "vehicleType": "Car",
    "vehicleNumber": "KA09AB1234",
    "connectorType": "CCS2"
  }'

# Cancel a booking
curl -X PATCH http://localhost:5000/api/bookings/1/cancel
```

See `API_TESTING.md` for a fuller set of sample requests/responses, including validation and
error-handling cases, that were used to test the API.

---

## 4. Implementation notes / short explanation

**Data model.** Stations carry name, location (lat/lng), address, city, charging type(s)
(AC/DC), connector type(s) (CCS2/Type2/CHAdeMO), power output, total/available slots, price
per unit, operating hours, contact info, amenities, rating, and status (active/maintenance).
Bookings capture user details (name, phone, email), the selected station, date, start/end
time, vehicle type/number, connector type, and a status (confirmed/cancelled).

**Availability.** Each station tracks `totalSlots` and `availableSlots`. Creating a confirmed
booking decrements `availableSlots` on that station; cancelling (or deleting) a
non-cancelled booking increments it back. This keeps "current availability" accurate without
needing to recompute it from the full booking history on every request.

**Validation.** All booking and station writes go through shared validators
(`middleware/validate.js`) that check required fields, string/number types, date format
(`YYYY-MM-DD`), 24-hour time format (`HH:MM`), that end time is after start time, that the
date/time isn't in the past, and valid email format. The API additionally checks
business-level rules on booking creation: the station must exist, be `active`, have a free
slot, and support the requested connector type — each returning an appropriate HTTP status
(400/404/409).

**Frontend.** A single HTML page with two tabs — *Find Stations* and *My Bookings* — avoids
a page reload for a small app like this. Station browsing lives in `stations.js` (search
with debounce, city/type/connector filters, an "available only" toggle, and a detail modal).
Booking lives in `bookings.js` (a validated booking form pre-filled with the chosen station's
supported connectors, a bookings list with status badges, and a detail modal that supports
rescheduling or cancelling a confirmed booking). `app.js` handles tab switching, a small modal
manager, and toast notifications; `api.js` centralizes all `fetch()` calls. Station
availability is shown with a small segmented "charge gauge" bar (filled cells = free slots)
that also color-shifts to amber when a station is running low — a callback to how EVs
themselves show state of charge.

**Styling.** Plain CSS using flexbox for all layout (control bars, station cards, booking
rows, modal actions), CSS custom properties for a consistent design system, and media queries
for responsiveness (3-column station grid → 2 → 1 as the viewport narrows; controls and modal
padding adapt on small screens).

---

## 5. What's demonstrated

- **Frontend:** semantic HTML structure, CSS + Flexbox layout, native HTML forms with inline
  validation and error messages, DOM manipulation (dynamic card/list rendering), JS event
  handling (click, submit, input/debounce, change, keydown for Esc-to-close), client-side
  input validation mirroring server rules, dynamic data rendering from the API, and a
  responsive interface down to mobile widths.
- **Backend:** Node.js + Express, REST conventions (GET/POST/PUT/PATCH/DELETE), JSON
  request/response handling, layered validation, correct HTTP status codes (200/201/400/404/
  409/500), centralized error handling, and an in-memory data layer standing in for a
  database.

## 6. Submission checklist

- [x] Source code (this repository)
- [ ] GitHub repository — push this folder and share the link
- [x] README with setup instructions (this file)
- [x] Working frontend + backend (run with `npm start` in `backend/`)
- [ ] Screenshots / API testing evidence — see `API_TESTING.md` for sample curl
      request/response pairs; add UI screenshots of the Stations and Bookings views once
      running locally
- [x] Short explanation of the implemented solution (section 4 above)
