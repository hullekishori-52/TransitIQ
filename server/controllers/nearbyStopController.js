
const Stop = require("../models/Stop");

const getNearbyStops = async (req, res) => {
  try {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);

    if (
      req.query.latitude === undefined ||
      req.query.longitude === undefined ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 ||
      longitude < -180 || longitude > 180
    ) {
      return res.status(400).json({
        message: "Valid latitude and longitude are required"
      });
    }

    const stops = await Stop.find();

    const toRadians = (degrees) => degrees * Math.PI / 180;

    const distanceInKm = (lat1, lon1, lat2, lon2) => {
      const dLat = toRadians(lat2 - lat1);
      const dLon = toRadians(lon2 - lon1);

      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(lat1)) *
          Math.cos(toRadians(lat2)) *
          Math.sin(dLon / 2) ** 2;

      return 6371 * 2 * Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a)
      );
    };

    const nearbyStops = stops
      .map((stop) => ({
        ...stop.toObject(),
        distanceKm: Number(
          distanceInKm(
            latitude,
            longitude,
            stop.latitude,
            stop.longitude
          ).toFixed(2)
        )
      }))
      .filter((stop) => stop.distanceKm <= 10)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return res.json({
      count: nearbyStops.length,
      radiusKm: 10,
      stops: nearbyStops
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to find nearby stops",
      error: error.message
    });
  }
};

module.exports = { getNearbyStops };
