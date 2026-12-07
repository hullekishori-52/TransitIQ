
const express = require("express");
const router = express.Router();

const { protect, authorizeRoles } = require("../middleware/auth");
const {
  getStops,
  createStop,
  updateStop,
  deleteStop
} = require("../controllers/stopController");

router.get("/", protect, getStops);
router.post("/", protect, authorizeRoles("admin"), createStop);
router.put("/:id", protect, authorizeRoles("admin"), updateStop);
router.delete("/:id", protect, authorizeRoles("admin"), deleteStop);

module.exports = router;
