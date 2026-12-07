
const express = require("express");
const router = express.Router();

const {
  updateBusLocation,
  getAllLiveBuses,
  getBusSuitability,
  getBusLocation,
  simulateLiveMovement
} = require("../controllers/locationController");

const { protect, authorizeRoles } = require("../middleware/auth");

// Driver updates their assigned bus location
router.put(
  "/update",
  protect,
  authorizeRoles("driver"),
  updateBusLocation
);

// Retrieve all active buses and their live locations simultaneously
router.get("/live/all", protect, getAllLiveBuses);

// Calculate user nearest stop distance, available buses, and suitability/ETA
router.get("/suitability", protect, getBusSuitability);

// Simulate slight live movement for testing and demos
router.post("/simulate", protect, simulateLiveMovement);

// View a single bus location by ID
router.get("/:busId", protect, getBusLocation);

module.exports = router;
