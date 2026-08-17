# API Testing Evidence

These requests were run against a local instance (`http://localhost:5000`) with
`npm start` in `backend/`. Re-run any of them yourself with curl, Postman, or
Insomnia — paste the same commands in and you should see equivalent responses
(booking IDs/timestamps will differ once you've created your own bookings).

## Health check

```
GET /api/health
```
```json
{"status":"ok","message":"EV Charging API is running."}
```

## List / search / filter stations

```
GET /api/stations?search=mysuru
```
```json
{
  "count": 2,
  "data": [
    { "id": 1, "name": "Infosys Mysuru Charge Hub", "city": "Mysuru", "...": "..." },
    { "id": 2, "name": "Mysuru Palace Fast Charge", "city": "Mysuru", "...": "..." }
  ]
}
```

```
GET /api/stations?chargingType=DC&minAvailable=1
```
```json
{ "count": 6, "data": [ "...six DC-capable stations with at least one free slot..." ] }
```

## Get a single station

```
GET /api/stations/1
```
```json
{ "data": { "id": 1, "name": "Infosys Mysuru Charge Hub", "availableSlots": 4, "totalSlots": 6, "...": "..." } }
```

```
GET /api/stations/999
```
```
404 Not Found
{"error":"Station with id 999 not found."}
```

## Create a booking — success

```
POST /api/bookings
Content-Type: application/json

{
  "userName": "Test User",
  "userPhone": "9999999999",
  "userEmail": "test@example.com",
  "stationId": 1,
  "date": "2026-09-01",
  "startTime": "10:00",
  "endTime": "11:00",
  "vehicleType": "Car",
  "vehicleNumber": "ka09ab1111",
  "connectorType": "CCS2"
}
```
```
201 Created
{
  "message": "Booking created.",
  "data": {
    "id": 2,
    "status": "confirmed",
    "createdAt": "2026-08-16T16:50:19.165Z",
    "userName": "Test User",
    "userPhone": "9999999999",
    "userEmail": "test@example.com",
    "stationId": 1,
    "date": "2026-09-01",
    "startTime": "10:00",
    "endTime": "11:00",
    "vehicleType": "Car",
    "vehicleNumber": "KA09AB1111",
    "connectorType": "CCS2"
  }
}
```
Station 1's `availableSlots` drops from 4 → 3 immediately after this call.

## Create a booking — validation failure (missing fields)

```
POST /api/bookings
{"userName":"X"}
```
```
400 Bad Request
{
  "error": "Validation failed.",
  "details": [
    "'userPhone' is required.",
    "'userEmail' is required.",
    "'stationId' is required.",
    "'date' is required.",
    "'startTime' is required.",
    "'endTime' is required.",
    "'vehicleType' is required.",
    "'vehicleNumber' is required.",
    "'connectorType' is required."
  ]
}
```

## Create a booking — unsupported connector

```
POST /api/bookings
{ "...": "...", "stationId": 1, "connectorType": "CHAdeMO" }
```
```
400 Bad Request
{
  "error": "Connector type 'CHAdeMO' is not supported at this station.",
  "supportedConnectors": ["CCS2", "Type2"]
}
```

## List bookings (with station summary attached)

```
GET /api/bookings
```
```json
{
  "count": 2,
  "data": [
    { "id": 1, "userName": "Rahul Sharma", "status": "confirmed", "station": { "id": 1, "name": "Infosys Mysuru Charge Hub", "city": "Mysuru" }, "...": "..." },
    { "id": 2, "userName": "Test User", "status": "confirmed", "station": { "id": 1, "name": "Infosys Mysuru Charge Hub", "city": "Mysuru" }, "...": "..." }
  ]
}
```

## Cancel a booking

```
PATCH /api/bookings/1/cancel
```
```json
{
  "message": "Booking cancelled.",
  "data": { "id": 1, "status": "cancelled", "...": "..." }
}
```
Station 1's `availableSlots` increases back by 1 after cancellation.

## Cancel an already-cancelled booking

```
PATCH /api/bookings/1/cancel
```
```
409 Conflict
{"error":"Booking is already cancelled."}
```

---

**Suggested screenshots to capture from your own run:**
1. Postman/curl output for the requests above.
2. The "Find Stations" UI showing the station grid, search box, and filters.
3. The station detail modal with the availability "charge gauge".
4. The booking form with a validation error showing (e.g. leave a field blank and submit).
5. The "My Bookings" tab showing a confirmed booking and, after cancelling, its updated status.
