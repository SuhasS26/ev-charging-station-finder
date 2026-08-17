// In-memory data store for charging stations.
// (Database/SQL not required for this assessment — using an in-memory array.)

let stations = [
  {
    id: 1,
    name: "Infosys Mysuru Charge Hub",
    city: "Mysuru",
    address: "Hebbal Industrial Area, Mysuru, Karnataka 570027",
    location: { lat: 12.3369, lng: 76.6205 },
    chargingTypes: ["AC", "DC"],
    connectorTypes: ["CCS2", "Type2"],
    powerOutputKW: 60,
    totalSlots: 6,
    availableSlots: 4,
    pricePerUnit: 14.5,
    operatingHours: { is24x7: true, open: null, close: null },
    contact: { phone: "+91-821-2345001", email: "mysuru.hub@evcharge.in" },
    amenities: ["Restroom", "Cafe", "WiFi"],
    rating: 4.5,
    status: "active"
  },
  {
    id: 2,
    name: "Mysuru Palace Fast Charge",
    city: "Mysuru",
    address: "Sayyaji Rao Road, Near Palace, Mysuru, Karnataka 570001",
    location: { lat: 12.3052, lng: 76.6552 },
    chargingTypes: ["DC"],
    connectorTypes: ["CCS2", "CHAdeMO"],
    powerOutputKW: 120,
    totalSlots: 4,
    availableSlots: 1,
    pricePerUnit: 18,
    operatingHours: { is24x7: false, open: "06:00", close: "23:00" },
    contact: { phone: "+91-821-2345002", email: "palace.charge@evcharge.in" },
    amenities: ["Parking", "Security"],
    rating: 4.2,
    status: "active"
  },
  {
    id: 3,
    name: "Bengaluru Airport Charging Bay",
    city: "Bengaluru",
    address: "Kempegowda International Airport, Devanahalli, Bengaluru 560300",
    location: { lat: 13.1986, lng: 77.7066 },
    chargingTypes: ["AC", "DC"],
    connectorTypes: ["CCS2", "Type2", "CHAdeMO"],
    powerOutputKW: 150,
    totalSlots: 10,
    availableSlots: 6,
    pricePerUnit: 20,
    operatingHours: { is24x7: true, open: null, close: null },
    contact: { phone: "+91-80-23456001", email: "airport.charge@evcharge.in" },
    amenities: ["Restroom", "Cafe", "WiFi", "Lounge"],
    rating: 4.7,
    status: "active"
  },
  {
    id: 4,
    name: "Koramangala EV Point",
    city: "Bengaluru",
    address: "80 Feet Road, Koramangala, Bengaluru 560034",
    location: { lat: 12.9352, lng: 77.6146 },
    chargingTypes: ["AC"],
    connectorTypes: ["Type2"],
    powerOutputKW: 22,
    totalSlots: 3,
    availableSlots: 0,
    pricePerUnit: 12,
    operatingHours: { is24x7: false, open: "07:00", close: "22:00" },
    contact: { phone: "+91-80-23456002", email: "koramangala@evcharge.in" },
    amenities: ["Cafe"],
    rating: 4.0,
    status: "active"
  },
  {
    id: 5,
    name: "Chennai OMR Highway Charger",
    city: "Chennai",
    address: "Old Mahabalipuram Road, Sholinganallur, Chennai 600119",
    location: { lat: 12.9010, lng: 80.2279 },
    chargingTypes: ["DC"],
    connectorTypes: ["CCS2"],
    powerOutputKW: 90,
    totalSlots: 5,
    availableSlots: 3,
    pricePerUnit: 16.5,
    operatingHours: { is24x7: true, open: null, close: null },
    contact: { phone: "+91-44-23456003", email: "omr.charge@evcharge.in" },
    amenities: ["Restroom", "Security"],
    rating: 4.3,
    status: "active"
  },
  {
    id: 6,
    name: "Hyderabad HiTech City Station",
    city: "Hyderabad",
    address: "HITEC City, Madhapur, Hyderabad, Telangana 500081",
    location: { lat: 17.4483, lng: 78.3915 },
    chargingTypes: ["AC", "DC"],
    connectorTypes: ["CCS2", "Type2"],
    powerOutputKW: 60,
    totalSlots: 8,
    availableSlots: 5,
    pricePerUnit: 15,
    operatingHours: { is24x7: false, open: "05:00", close: "23:30" },
    contact: { phone: "+91-40-23456004", email: "hitec.charge@evcharge.in" },
    amenities: ["WiFi", "Cafe", "Parking"],
    rating: 4.4,
    status: "active"
  },
  {
    id: 7,
    name: "Mangaluru Coastal Charge Point",
    city: "Mangaluru",
    address: "Kankanady, Mangaluru, Karnataka 575002",
    location: { lat: 12.8698, lng: 74.8430 },
    chargingTypes: ["AC"],
    connectorTypes: ["Type2"],
    powerOutputKW: 22,
    totalSlots: 2,
    availableSlots: 2,
    pricePerUnit: 11.5,
    operatingHours: { is24x7: false, open: "08:00", close: "20:00" },
    contact: { phone: "+91-824-2345005", email: "mangaluru@evcharge.in" },
    amenities: ["Parking"],
    rating: 3.9,
    status: "maintenance"
  },
  {
    id: 8,
    name: "Pune Hinjewadi Tech Charge",
    city: "Pune",
    address: "Hinjewadi Phase 2, Pune, Maharashtra 411057",
    location: { lat: 18.5912, lng: 73.7389 },
    chargingTypes: ["AC", "DC"],
    connectorTypes: ["CCS2", "Type2", "CHAdeMO"],
    powerOutputKW: 100,
    totalSlots: 7,
    availableSlots: 7,
    pricePerUnit: 17,
    operatingHours: { is24x7: true, open: null, close: null },
    contact: { phone: "+91-20-23456006", email: "hinjewadi@evcharge.in" },
    amenities: ["Restroom", "Cafe", "WiFi", "Security"],
    rating: 4.6,
    status: "active"
  }
];

let nextId = stations.length + 1;

module.exports = {
  getAll: () => stations,
  getById: (id) => stations.find((s) => s.id === Number(id)),
  create: (station) => {
    const newStation = { id: nextId++, ...station };
    stations.push(newStation);
    return newStation;
  },
  update: (id, updates) => {
    const idx = stations.findIndex((s) => s.id === Number(id));
    if (idx === -1) return null;
    stations[idx] = { ...stations[idx], ...updates, id: stations[idx].id };
    return stations[idx];
  },
  remove: (id) => {
    const idx = stations.findIndex((s) => s.id === Number(id));
    if (idx === -1) return false;
    stations.splice(idx, 1);
    return true;
  },
  adjustAvailability: (id, delta) => {
    const station = stations.find((s) => s.id === Number(id));
    if (!station) return null;
    station.availableSlots = Math.max(
      0,
      Math.min(station.totalSlots, station.availableSlots + delta)
    );
    return station;
  }
};
