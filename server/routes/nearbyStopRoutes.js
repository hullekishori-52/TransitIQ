
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth");
const { getNearbyStops } = require("../controllers/nearbyStopController");

router.get("/", protect, getNearbyStops);

module.exports = router;
