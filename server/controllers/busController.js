const Bus = require("../models/Bus");
const BusLocation = require("../models/BusLocation");
const Stop = require("../models/Stop");

// Add a new bus
const createBus = async (req, res) => {
    try {
        const {
            busNumber,
            busName,
            source,
            destination,
            route,
            status
        } = req.body;

        if (!busNumber || !busName || !source || !destination) {
            return res.status(400).json({
                message: "Bus number, name, source, and destination are required"
            });
        }

        const existingBus = await Bus.findOne({ busNumber });

        if (existingBus) {
            return res.status(409).json({
                message: "A bus with this number already exists"
            });
        }

        const bus = await Bus.create({
            busNumber,
            busName,
            source,
            destination,
            route,
            status
        });

        return res.status(201).json({
            message: "Bus created successfully",
            bus
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to create bus",
            error: error.message
        });
    }
};

// Get all buses with their live GPS telemetry location attached
const getAllBuses = async (req, res) => {
    try {
        const buses = await Bus.find()
            .populate("driver", "name email")
            .sort({ createdAt: -1 })
            .lean();

        const busIds = buses.map((b) => b._id);
        const locations = await BusLocation.find({ bus: { $in: busIds } }).lean();
        const locationMap = new Map();
        locations.forEach((loc) => {
            locationMap.set(loc.bus.toString(), loc);
        });

        const busesWithLocations = buses.map((bus) => {
            const loc = locationMap.get(bus._id.toString());
            return {
                ...bus,
                location: loc
                    ? {
                        latitude: Number(loc.latitude),
                        longitude: Number(loc.longitude),
                        speed: loc.speed || 0,
                        heading: loc.heading || 0,
                        lastUpdated: loc.lastUpdated || loc.updatedAt || loc.recordedAt || new Date()
                    }
                    : null
            };
        });

        return res.status(200).json({
            count: busesWithLocations.length,
            buses: busesWithLocations
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch buses",
            error: error.message
        });
    }
};

// Get one bus by MongoDB ID
const getBusById = async (req, res) => {
    try {
        const bus = await Bus.findById(req.params.id)
            .populate("driver", "name email");

        if (!bus) {
            return res.status(404).json({
                message: "Bus not found"
            });
        }

        return res.status(200).json({ bus });
    } catch (error) {
        return res.status(400).json({
            message: "Invalid bus ID",
            error: error.message
        });
    }
};


const assignDriver = async (req, res) => {
    try {
        const { driverId } = req.body;
        const busId = req.params.id;

        if (!driverId) {
            return res.status(400).json({
                message: "Driver ID is required"
            });
        }

        // Find the bus
        const bus = await Bus.findById(busId);

        if (!bus) {
            return res.status(404).json({
                message: "Bus not found"
            });
        }

        // Find and validate the driver account
        const User = require("../models/User");
        const driver = await User.findById(driverId);

        if (!driver || driver.role !== "driver") {
            return res.status(404).json({
                message: "Valid driver account not found"
            });
        }

        // Assign driver to bus
        bus.driver = driver._id;
        await bus.save();

        return res.status(200).json({
            message: "Driver assigned successfully",
            bus
        });

    } catch (error) {
        return res.status(400).json({
            message: "Failed to assign driver",
            error: error.message
        });
    }
};


const updateBus = async (req, res) => {
    try {
        const { busNumber, busName, source, destination, route, status, driver } = req.body;
        const bus = await Bus.findById(req.params.id);

        if (!bus) {
            return res.status(404).json({ message: "Bus not found" });
        }

        if (busNumber) bus.busNumber = busNumber;
        if (busName) bus.busName = busName;
        if (source) bus.source = source;
        if (destination) bus.destination = destination;
        if (Array.isArray(route)) bus.route = route;
        if (status) bus.status = status;
        if (driver !== undefined) bus.driver = driver || null;

        await bus.save();

        return res.status(200).json({
            message: "Bus updated successfully",
            bus
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to update bus",
            error: error.message
        });
    }
};

const deleteBus = async (req, res) => {
    try {
        const bus = await Bus.findByIdAndDelete(req.params.id);

        if (!bus) {
            return res.status(404).json({ message: "Bus not found" });
        }

        return res.status(200).json({
            message: "Bus deleted successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to delete bus",
            error: error.message
        });
    }
};

// Driver registers or binds their bus and route
const registerDriverBus = async (req, res) => {
    try {
        const { busNumber, busName, source, destination, route } = req.body;
        const driverId = req.user._id;

        if (!busNumber || !busName || !source || !destination) {
            return res.status(400).json({
                message: "Bus number, bus name, source, and destination are required."
            });
        }

        const normalizedBusNumber = busNumber.trim().toUpperCase();
        let bus = await Bus.findOne({ busNumber: normalizedBusNumber });

        const routeStops = Array.isArray(route)
            ? route
            : typeof route === "string"
            ? route.split(",").map((s) => s.trim()).filter(Boolean)
            : [];

        if (bus) {
            bus.busName = busName.trim();
            bus.source = source.trim();
            bus.destination = destination.trim();
            if (routeStops.length > 0) bus.route = routeStops;
            bus.driver = driverId;
            bus.status = "active";
            await bus.save();
        } else {
            bus = await Bus.create({
                busNumber: normalizedBusNumber,
                busName: busName.trim(),
                source: source.trim(),
                destination: destination.trim(),
                route: routeStops,
                status: "active",
                driver: driverId
            });
        }

        const populatedBus = await Bus.findById(bus._id).populate("driver", "name email");

        return res.status(200).json({
            message: "Bus and route registered successfully.",
            bus: populatedBus
        });
    } catch (error) {
        console.error("Driver bus registration error:", error.message);
        return res.status(500).json({
            message: "Failed to register bus and route.",
            error: error.message
        });
    }
};

module.exports = {
    createBus,
    getAllBuses,
    getBusById,
    assignDriver,
    updateBus,
    deleteBus,
    registerDriverBus
};