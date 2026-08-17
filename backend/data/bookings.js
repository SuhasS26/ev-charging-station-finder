// In-memory data store for bookings.

let bookings = [
  {
    id: 1,
    userName: "Rahul Sharma",
    userPhone: "+91-9876543210",
    userEmail: "rahul.sharma@example.com",
    stationId: 1,
    date: "2026-08-20",
    startTime: "10:00",
    endTime: "11:00",
    vehicleType: "Car",
    vehicleNumber: "KA09MZ1234",
    connectorType: "CCS2",
    status: "confirmed",
    createdAt: "2026-08-14T09:12:00.000Z"
  }
];

let nextId = bookings.length + 1;

module.exports = {
  getAll: () => bookings,
  getById: (id) => bookings.find((b) => b.id === Number(id)),
  create: (booking) => {
    const newBooking = {
      id: nextId++,
      status: "confirmed",
      createdAt: new Date().toISOString(),
      ...booking
    };
    bookings.push(newBooking);
    return newBooking;
  },
  update: (id, updates) => {
    const idx = bookings.findIndex((b) => b.id === Number(id));
    if (idx === -1) return null;
    bookings[idx] = { ...bookings[idx], ...updates, id: bookings[idx].id };
    return bookings[idx];
  },
  remove: (id) => {
    const idx = bookings.findIndex((b) => b.id === Number(id));
    if (idx === -1) return false;
    bookings.splice(idx, 1);
    return true;
  }
};
