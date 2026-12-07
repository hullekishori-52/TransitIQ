
const Bus = require("../models/Bus");
const BusLocation = require("../models/BusLocation");
const Stop = require("../models/Stop");

// Helper: Haversine distance in kilometers
const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  const toRadians = (deg) => (deg * Math.PI) / 180;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Helper: Format minutes into human-readable string (hours + minutes)
const formatETA = (totalMinutes) => {
  if (totalMinutes <= 1) return "1 min";
  const hours = Math.floor(totalMinutes / 60);
  const mins = Math.round(totalMinutes % 60);
  if (hours > 0) {
    return mins > 0 ? `${hours} hr ${mins} min` : `${hours} hr`;
  }
  return `${mins} min`;
};

// Driver updates the location of their assigned bus
const updateBusLocation = async (req, res) => {
  try {
    const { latitude, longitude, speed, heading } = req.body;

    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        message: "Valid numeric latitude and longitude are required"
      });
    }

    if (req.user?.role === "driver" && req.user?.approvalStatus !== "approved") {
      return res.status(403).json({
        message: "Driver is not authorized. Pending or revoked drivers cannot broadcast GPS telemetry until approved by an administrator."
      });
    }

    const bus = await Bus.findOne({ driver: req.user.id });

    if (!bus) {
      return res.status(404).json({
        message: "No bus is assigned to this driver"
      });
    }

    const location = await BusLocation.findOneAndUpdate(
      { bus: bus._id },
      {
        bus: bus._id,
        driver: req.user.id,
        latitude,
        longitude,
        ...(typeof speed === "number" && speed >= 0 ? { speed } : {}),
        ...(typeof heading === "number" && heading >= 0 && heading <= 360 ? { heading } : {}),
        recordedAt: new Date()
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true
      }
    );

    return res.status(200).json({
      message: "Bus location updated successfully",
      location
    });
  } catch (error) {
    console.error("Update bus location error:", error.message);
    return res.status(500).json({
      message: "Failed to update bus location",
      error: error.message
    });
  }
};

// Retrieve all live bus locations simultaneously
const getAllLiveBuses = async (req, res) => {
  try {
    const buses = await Bus.find({ status: "active" })
      .populate("driver", "name email")
      .lean();

    const busIds = buses.map((b) => b._id);
    const locations = await BusLocation.find({ bus: { $in: busIds } }).lean();

    const locationMap = new Map();
    locations.forEach((loc) => {
      locationMap.set(loc.bus.toString(), loc);
    });

    const liveBuses = buses.map((bus) => {
      const loc = locationMap.get(bus._id.toString());
      return {
        _id: bus._id,
        busNumber: bus.busNumber,
        busName: bus.busName,
        source: bus.source,
        destination: bus.destination,
        route: bus.route || [],
        status: bus.status,
        driver: bus.driver,
        hasLocation: !!loc,
        location: loc
          ? {
              latitude: loc.latitude,
              longitude: loc.longitude,
              speed: loc.speed || 0,
              heading: loc.heading || 0,
              recordedAt: loc.recordedAt || loc.updatedAt
            }
          : null
      };
    });

    return res.status(200).json({
      count: liveBuses.length,
      buses: liveBuses
    });
  } catch (error) {
    console.error("Get all live buses error:", error.message);
    return res.status(500).json({
      message: "Failed to retrieve live bus locations",
      error: error.message
    });
  }
};

// Check bus availability and suitability based on passenger's location & destination
const getBusSuitability = async (req, res) => {
  try {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);
    const destinationQuery = (req.query.destination || "").trim().toLowerCase();

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        message: "Valid numeric latitude and longitude query parameters are required"
      });
    }

    // 1. Find all stops and calculate distance from user to each stop
    const stops = await Stop.find().lean();
    const rankedStops = stops
      .map((stop) => {
        const distKm = calculateDistanceKm(
          latitude,
          longitude,
          stop.latitude,
          stop.longitude
        );
        return {
          ...stop,
          distanceKm: Number(distKm.toFixed(2)),
          walkMinutes: Math.max(1, Math.round((distKm / 4.5) * 60)) // average walking speed 4.5 km/h
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);

    const nearestStop = rankedStops[0] || null;

    // 2. Fetch all active buses with their live locations
    const buses = await Bus.find({ status: "active" })
      .populate("driver", "name email")
      .lean();

    const busIds = buses.map((b) => b._id);
    const locations = await BusLocation.find({ bus: { $in: busIds } }).lean();

    const locationMap = new Map();
    locations.forEach((loc) => {
      locationMap.set(loc.bus.toString(), loc);
    });

    // 3. For each bus, compute real-time distance and ETA to nearest stop (or to user)
    const evaluatedBuses = buses.map((bus) => {
      const loc = locationMap.get(bus._id.toString());
      const hasLiveLoc = !!loc && loc.latitude != null && loc.longitude != null;

      let distanceToUserKm = null;
      let distanceToStopKm = null;
      let etaMinutes = null;
      let etaFormatted = "Unknown";
      let effectiveSpeed = 25; // default urban speed in km/h

      if (hasLiveLoc) {
        // Distance from bus to user
        distanceToUserKm = Number(
          calculateDistanceKm(
            loc.latitude,
            loc.longitude,
            latitude,
            longitude
          ).toFixed(2)
        );

        // Distance from bus to user's nearest stop
        if (nearestStop) {
          distanceToStopKm = Number(
            calculateDistanceKm(
              loc.latitude,
              loc.longitude,
              nearestStop.latitude,
              nearestStop.longitude
            ).toFixed(2)
          );
        } else {
          distanceToStopKm = distanceToUserKm;
        }

        // Speed (km/h)
        effectiveSpeed = loc.speed && loc.speed > 8 ? loc.speed : 28;

        // ETA to reach the nearest stop
        etaMinutes = Math.max(
          1,
          Math.round((distanceToStopKm / effectiveSpeed) * 60)
        );
        etaFormatted = formatETA(etaMinutes);
      }

      // Check route relevance
      const fullRouteNames = [
        bus.source,
        ...(bus.route || []),
        bus.destination
      ].map((s) => s.toLowerCase());

      const servesNearestStop = nearestStop
        ? fullRouteNames.some((stopName) =>
            stopName.includes(nearestStop.name.toLowerCase()) ||
            nearestStop.name.toLowerCase().includes(stopName)
          )
        : true;

      const servesDestination = destinationQuery
        ? fullRouteNames.some((stopName) =>
            stopName.includes(destinationQuery)
          )
        : true;

      // Estimated standard ticket fare based on distance (base ₹10 + ₹2.5/km)
      const estimatedFare = distanceToStopKm
        ? Math.max(12, Math.round(10 + distanceToStopKm * 2.5))
        : 20;

      // Suitability Badges
      let suitabilityBadge = "Standard Route";
      let suitabilityReason = "Regular service";

      if (hasLiveLoc) {
        if (distanceToStopKm < 1.2 || (etaMinutes && etaMinutes <= 4)) {
          suitabilityBadge = "Approaching Now";
          suitabilityReason = `Arriving at ${nearestStop?.name || "your stop"} in ${etaFormatted}!`;
        } else if (servesDestination && destinationQuery) {
          suitabilityBadge = "Direct Route";
          suitabilityReason = `Direct connection to ${destinationQuery}`;
        } else if (effectiveSpeed >= 40) {
          suitabilityBadge = "Express Transit";
          suitabilityReason = "Fast-track transit with minimal stops";
        }
      }

      return {
        _id: bus._id,
        busNumber: bus.busNumber,
        busName: bus.busName,
        source: bus.source,
        destination: bus.destination,
        route: bus.route || [],
        status: bus.status,
        driver: bus.driver,
        hasLocation: hasLiveLoc,
        location: hasLiveLoc
          ? {
              latitude: loc.latitude,
              longitude: loc.longitude,
              speed: loc.speed || 0,
              heading: loc.heading || 0,
              recordedAt: loc.recordedAt || loc.updatedAt
            }
          : null,
        distanceToUserKm,
        distanceToStopKm,
        etaMinutes,
        etaFormatted,
        servesNearestStop,
        servesDestination,
        estimatedFare,
        suitabilityBadge,
        suitabilityReason
      };
    });

    // Rank: first by route relevance, then by shortest ETA
    const sortedBuses = evaluatedBuses.sort((a, b) => {
      if (a.servesDestination !== b.servesDestination) {
        return b.servesDestination ? 1 : -1;
      }
      if (a.servesNearestStop !== b.servesNearestStop) {
        return b.servesNearestStop ? 1 : -1;
      }
      if (a.etaMinutes != null && b.etaMinutes != null) {
        return a.etaMinutes - b.etaMinutes;
      }
      return (a.hasLocation ? -1 : 1);
    });

    // Mark the best bus with "Fastest Arrival"
    if (sortedBuses.length > 0 && sortedBuses[0].hasLocation) {
      sortedBuses[0].isRecommended = true;
      if (sortedBuses[0].suitabilityBadge !== "Approaching Now") {
        sortedBuses[0].suitabilityBadge = "Fastest Arrival (Recommended)";
      }
    }

    return res.status(200).json({
      passengerLocation: { latitude, longitude },
      nearestStop,
      nearbyStops: rankedStops.slice(0, 6),
      buses: sortedBuses
    });
  } catch (error) {
    console.error("Get bus suitability error:", error.message);
    return res.status(500).json({
      message: "Failed to calculate bus suitability",
      error: error.message
    });
  }
};

// Retrieve single bus location
const getBusLocation = async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.busId);

    if (!bus) {
      return res.status(404).json({
        message: "Bus not found"
      });
    }

    const location = await BusLocation.findOne({ bus: bus._id });

    if (!location) {
      return res.status(404).json({
        message: "No location available for this bus yet"
      });
    }

    return res.status(200).json({
      message: "Latest bus location retrieved successfully",
      location
    });
  } catch (error) {
    console.error("Get bus location error:", error.message);
    return res.status(400).json({
      message: "Invalid bus ID",
      error: error.message
    });
  }
};

// Movement simulation helper (for testing/demoing live motion)
const simulateLiveMovement = async (req, res) => {
  try {
    const locations = await BusLocation.find();
    const updated = [];

    for (const loc of locations) {
      // Gentle random jitter along road coordinates
      const deltaLat = (Math.random() - 0.48) * 0.0012;
      const deltaLon = (Math.random() - 0.48) * 0.0012;
      const newLat = Number((loc.latitude + deltaLat).toFixed(6));
      const newLon = Number((loc.longitude + deltaLon).toFixed(6));
      const newSpeed = Math.floor(25 + Math.random() * 25);
      const newHeading = Math.floor((loc.heading + 15) % 360);

      loc.latitude = newLat;
      loc.longitude = newLon;
      loc.speed = newSpeed;
      loc.heading = newHeading;
      loc.recordedAt = new Date();
      await loc.save();

      updated.push({
        bus: loc.bus,
        latitude: newLat,
        longitude: newLon,
        speed: newSpeed
      });
    }

    return res.status(200).json({
      message: "Simulated bus movement updated",
      updated
    });
  } catch (error) {
    return res.status(500).json({
      message: "Simulation failed",
      error: error.message
    });
  }
};

module.exports = {
  updateBusLocation,
  getAllLiveBuses,
  getBusSuitability,
  getBusLocation,
  simulateLiveMovement
};
