
const Stop = require("../models/Stop");

const getStops = async (req, res) => {
  try {
    const stops = await Stop.find().sort({ city: 1, name: 1 });
    res.json({ count: stops.length, stops });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch stops" });
  }
};

const createStop = async (req, res) => {
  try {
    const { name, stopName, city, latitude, longitude } = req.body;
    const finalName = (name || stopName || "").trim();
    const finalCity = (city || "").trim();
    const lat = Number(latitude);
    const lon = Number(longitude);

    if (
      !finalName ||
      !finalCity ||
      isNaN(lat) ||
      isNaN(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      return res.status(400).json({
        message: "Enter valid stop name, city, and coordinates (Latitude: -90 to 90, Longitude: -180 to 180)"
      });
    }

    const stop = await Stop.create({
      name: finalName,
      city: finalCity,
      latitude: lat,
      longitude: lon
    });

    res.status(201).json({ message: "Stop created successfully", stop });
  } catch (error) {
    res.status(500).json({
      message: "Failed to create stop",
      error: error.message
    });
  }
};

const updateStop = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, stopName, city, latitude, longitude } = req.body;
    const finalName = (name || stopName || "").trim();
    const finalCity = (city || "").trim();
    const lat = Number(latitude);
    const lon = Number(longitude);

    if (
      !finalName ||
      !finalCity ||
      isNaN(lat) ||
      isNaN(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      return res.status(400).json({
        message: "Enter valid stop name, city, and coordinates (Latitude: -90 to 90, Longitude: -180 to 180)"
      });
    }

    const stop = await Stop.findByIdAndUpdate(
      id,
      {
        name: finalName,
        city: finalCity,
        latitude: lat,
        longitude: lon
      },
      { new: true, runValidators: true }
    );

    if (!stop) {
      return res.status(404).json({ message: "Stop not found" });
    }

    res.json({ message: "Stop updated successfully", stop });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update stop",
      error: error.message
    });
  }
};

const deleteStop = async (req, res) => {
  try {
    const { id } = req.params;
    const stop = await Stop.findByIdAndDelete(id);

    if (!stop) {
      return res.status(404).json({ message: "Stop not found" });
    }

    res.json({ message: "Stop deleted successfully", stopId: id });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete stop",
      error: error.message
    });
  }
};

module.exports = { getStops, createStop, updateStop, deleteStop };

