const User = require("../models/User");
const Bus = require("../models/Bus");
const Stop = require("../models/Stop");
const BusLocation = require("../models/BusLocation");
const bcrypt = require("bcryptjs");

// Get all pending driver registration requests
const getPendingDrivers = async (req, res) => {
  try {
    const drivers = await User.find({
      role: "driver",
      approvalStatus: { $in: ["pending", undefined, null] }
    }).select("-password");

    return res.status(200).json({
      count: drivers.length,
      drivers
    });
  } catch (error) {
    console.error("Get pending drivers error:", error.message);
    return res.status(500).json({
      message: "Failed to retrieve pending driver requests."
    });
  }
};

// Get all drivers (pending, approved, rejected)
const getAllDrivers = async (req, res) => {
  try {
    const drivers = await User.find({ role: "driver" }).select("-password");
    const formatted = drivers.map((d) => ({
      ...d.toObject(),
      approvalStatus: d.approvalStatus || "pending"
    }));
    return res.status(200).json({
      count: formatted.length,
      drivers: formatted
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to retrieve drivers.",
      error: error.message
    });
  }
};

// Approve or reject a driver
const updateDriverApproval = async (req, res) => {
  try {
    const { driverId } = req.params;
    const { status } = req.body;

    if (!["approved", "rejected", "pending"].includes(status)) {
      return res.status(400).json({
        message: "Status must be approved, rejected, or pending."
      });
    }

    const driver = await User.findOne({
      _id: driverId,
      role: "driver"
    });

    if (!driver) {
      return res.status(404).json({
        message: "Driver not found."
      });
    }

    driver.approvalStatus = status;
    await driver.save();

    return res.status(200).json({
      message: `Driver ${status} successfully.`,
      driver: {
        id: driver._id,
        name: driver.name,
        email: driver.email,
        role: driver.role,
        approvalStatus: driver.approvalStatus
      }
    });
  } catch (error) {
    console.error("Update driver approval error:", error.message);
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid driver ID."
      });
    }
    return res.status(500).json({
      message: "Failed to update driver approval."
    });
  }
};

// Get fleet dashboard metrics & analytics for Transport Authority
const getFleetAnalytics = async (req, res) => {
  try {
    const [totalBuses, activeBuses, delayedBuses, totalDrivers, activeDrivers, totalStops, pendingDrivers, revokedDrivers] = await Promise.all([
      Bus.countDocuments(),
      Bus.countDocuments({ status: "active" }),
      Bus.countDocuments({ status: "delayed" }),
      User.countDocuments({ role: "driver" }),
      User.countDocuments({ role: "driver", approvalStatus: "approved" }),
      Stop.countDocuments(),
      User.countDocuments({ role: "driver", approvalStatus: "pending" }),
      User.countDocuments({ role: "driver", approvalStatus: "rejected" })
    ]);

    const offlineBuses = Math.max(0, totalBuses - activeBuses - delayedBuses);

    // Activity timeline / status distribution for Recharts
    const statusDistribution = [
      { name: "Active", value: activeBuses, color: "#10b981" },
      { name: "Delayed", value: delayedBuses, color: "#f59e0b" },
      { name: "Offline", value: offlineBuses, color: "#ef4444" }
    ];

    const hourlyActivity = [
      { time: "06:00", onTime: 12, delayed: 1 },
      { time: "08:00", onTime: 28, delayed: 4 },
      { time: "10:00", onTime: 32, delayed: 5 },
      { time: "12:00", onTime: 24, delayed: 3 },
      { time: "14:00", onTime: 26, delayed: 2 },
      { time: "16:00", onTime: 34, delayed: 6 },
      { time: "18:00", onTime: 38, delayed: 7 },
      { time: "20:00", onTime: 22, delayed: 3 }
    ];

    const routePerformance = [
      { route: "Sangli-Pune", efficiency: 94, buses: 6 },
      { route: "Sangli-Miraj", efficiency: 98, buses: 8 },
      { route: "Karad-Kolhapur", efficiency: 89, buses: 4 },
      { route: "Satara-Sangli", efficiency: 91, buses: 5 }
    ];

    return res.status(200).json({
      kpis: {
        totalBuses,
        activeBuses,
        delayedBuses,
        offlineBuses,
        totalDrivers,
        activeDrivers,
        pendingDrivers,
        revokedDrivers,
        totalStops,
        activeAlerts: delayedBuses + pendingDrivers
      },
      statusDistribution,
      hourlyActivity,
      routePerformance
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load fleet analytics",
      error: error.message
    });
  }
};

// Quick Seed Fleet Data (Real Maharashtra Transit Fleet)
const seedFleetData = async (req, res) => {
  try {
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

    for (const s of stopsData) {
      await Stop.findOneAndUpdate(
        { name: s.name },
        { ...s, location: { type: "Point", coordinates: [s.longitude, s.latitude] } },
        { upsert: true, new: true }
      );
    }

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
    }

    return res.status(200).json({
      message: "Successfully seeded Maharashtra transit network (10 stops, 4 active buses, live telemetry).",
      totalStops: stopsData.length,
      totalBuses: busesData.length
    });
  } catch (err) {
    console.error("Seed fleet error:", err);
    return res.status(500).json({
      message: "Failed to seed fleet data",
      error: err.message
    });
  }
};

// Admin directly creates and authorizes a driver
const createAdminDriver = async (req, res) => {
  try {
    const { name, email, password, assignBusId } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: "Driver name, email, and password are required."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        message: "An account with this email address already exists."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const driver = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "driver",
      approvalStatus: "approved"
    });

    if (assignBusId) {
      await Bus.findByIdAndUpdate(assignBusId, { driver: driver._id });
    }

    return res.status(201).json({
      message: `Driver "${driver.name}" created and authorized with full telemetry broadcast permission.`,
      driver: {
        _id: driver._id,
        name: driver.name,
        email: driver.email,
        role: driver.role,
        approvalStatus: driver.approvalStatus
      }
    });
  } catch (error) {
    console.error("Create driver account error:", error.message);
    return res.status(500).json({
      message: "Failed to create driver account.",
      error: error.message
    });
  }
};

// Admin removes a driver account
const deleteDriver = async (req, res) => {
  try {
    const { driverId } = req.params;
    const driver = await User.findOneAndDelete({ _id: driverId, role: "driver" });

    if (!driver) {
      return res.status(404).json({ message: "Driver not found." });
    }

    // Unassign driver from any assigned buses
    await Bus.updateMany({ driver: driverId }, { $set: { driver: null } });

    return res.status(200).json({
      message: `Driver "${driver.name}" removed successfully.`,
      driverId
    });
  } catch (error) {
    console.error("Delete driver error:", error.message);
    return res.status(500).json({
      message: "Failed to delete driver.",
      error: error.message
    });
  }
};

module.exports = {
  getPendingDrivers,
  getAllDrivers,
  updateDriverApproval,
  getFleetAnalytics,
  seedFleetData,
  createAdminDriver,
  deleteDriver
};
