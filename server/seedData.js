/**
 * TransitIQ - Rapid Fleet Data Seeder
 * Run with: node seedData.js
 * Or: npm run seed (from server directory)
 */
require("dotenv").config();
const mongoose = require("mongoose");
const Stop = require("./models/Stop");
const Bus = require("./models/Bus");
const BusLocation = require("./models/BusLocation");
const User = require("./models/User");
const bcrypt = require("bcryptjs");

const MONGODB_URI = process.env.MONGO_URI || process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("❌ MONGO_URI not found in server/.env");
  process.exit(1);
}

const stopsData = [
  { name: "Sangli Central Bus Stand (CBS)", city: "Sangli", latitude: 16.8578, longitude: 74.5645 },
  { name: "Vishrambag Circle", city: "Sangli", latitude: 16.8455, longitude: 74.6015 },
  { name: "Willingdon College Campus", city: "Sangli", latitude: 16.8420, longitude: 74.6100 },
  { name: "Ganpati Mandir", city: "Sangli", latitude: 16.8540, longitude: 74.5680 },
  { name: "Miraj Railway Junction", city: "Miraj", latitude: 16.8280, longitude: 74.6420 },
  { name: "Kupwad MIDC Terminal", city: "Sangli", latitude: 16.8720, longitude: 74.6210 },
  { name: "Kolhapur CBS (Central)", city: "Kolhapur", latitude: 16.7050, longitude: 74.2433 },
  { name: "Karad Bus Stand", city: "Karad", latitude: 17.2890, longitude: 74.1810 },
  { name: "Satara Central Depot", city: "Satara", latitude: 17.6805, longitude: 74.0183 },
  { name: "Swargate Bus Station, Pune", city: "Pune", latitude: 18.5018, longitude: 73.8580 }
];

const busesData = [
  {
    busNumber: "MH10AB1234",
    busName: "Sangli - Swargate Superfast",
    source: "Sangli Central Bus Stand (CBS)",
    destination: "Swargate Bus Station, Pune",
    route: [
      "Sangli Central Bus Stand (CBS)",
      "Vishrambag Circle",
      "Miraj Railway Junction",
      "Karad Bus Stand",
      "Satara Central Depot",
      "Swargate Bus Station, Pune"
    ],
    status: "active",
    location: { latitude: 16.8490, longitude: 74.5900, speed: 38, heading: 45 }
  },
  {
    busNumber: "MH10CD5678",
    busName: "Miraj - Sangli Metro Link",
    source: "Miraj Railway Junction",
    destination: "Sangli Central Bus Stand (CBS)",
    route: [
      "Miraj Railway Junction",
      "Willingdon College Campus",
      "Vishrambag Circle",
      "Ganpati Mandir",
      "Sangli Central Bus Stand (CBS)"
    ],
    status: "active",
    location: { latitude: 16.8350, longitude: 74.6250, speed: 32, heading: 290 }
  },
  {
    busNumber: "MH10EF9012",
    busName: "Kolhapur Intercity Express",
    source: "Sangli Central Bus Stand (CBS)",
    destination: "Kolhapur CBS (Central)",
    route: [
      "Sangli Central Bus Stand (CBS)",
      "Vishrambag Circle",
      "Kolhapur CBS (Central)"
    ],
    status: "active",
    location: { latitude: 16.7800, longitude: 74.4000, speed: 45, heading: 220 }
  },
  {
    busNumber: "MH10GH3456",
    busName: "Kupwad Industrial Shuttle",
    source: "Sangli Central Bus Stand (CBS)",
    destination: "Kupwad MIDC Terminal",
    route: [
      "Sangli Central Bus Stand (CBS)",
      "Ganpati Mandir",
      "Vishrambag Circle",
      "Kupwad MIDC Terminal"
    ],
    status: "active",
    location: { latitude: 16.8620, longitude: 74.6050, speed: 28, heading: 60 }
  }
];

async function seed() {
  try {
    console.log("Connecting to MongoDB Atlas...");
    await mongoose.connect(MONGODB_URI);
    console.log("✅ MongoDB Connected");

    console.log("Seeding transit stops...");
    for (const s of stopsData) {
      await Stop.findOneAndUpdate(
        { name: s.name },
        { ...s, location: { type: "Point", coordinates: [s.longitude, s.latitude] } },
        { upsert: true, new: true }
      );
      console.log(`  ✓ Stop: ${s.name}`);
    }

    console.log("Seeding fleet buses & live telemetry...");
    for (const b of busesData) {
      const bus = await Bus.findOneAndUpdate(
        { busNumber: b.busNumber },
        {
          busNumber: b.busNumber,
          busName: b.busName,
          source: b.source,
          destination: b.destination,
          route: b.route,
          status: b.status
        },
        { upsert: true, new: true }
      );

      await BusLocation.findOneAndUpdate(
        { bus: bus._id },
        {
          bus: bus._id,
          latitude: b.location.latitude,
          longitude: b.location.longitude,
          location: {
            type: "Point",
            coordinates: [b.location.longitude, b.location.latitude]
          },
          speed: b.location.speed,
          heading: b.location.heading,
          lastUpdated: new Date()
        },
        { upsert: true, new: true }
      );
      console.log(`  ✓ Bus: ${b.busNumber} (${b.busName})`);
    }

    console.log("\n🎉 Fast data seeding complete! Total: 10 Stops, 4 Buses with Live GPS.");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seed error:", err);
    process.exit(1);
  }
}

seed();
