
const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const {
  getPassengerProfile,
  updatePassengerPreferences,
  generateSingleTicket
} = require("../controllers/passengerController");

router.get("/profile", protect, getPassengerProfile);
router.put("/preferences", protect, updatePassengerPreferences);
router.post("/ticket", protect, generateSingleTicket);

module.exports = router;
