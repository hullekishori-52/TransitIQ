const express = require("express");
const router = express.Router();

const {
  protect,
  authorizeRoles
} = require("../middleware/auth");

const {
  getPendingDrivers,
  getAllDrivers,
  updateDriverApproval,
  getFleetAnalytics,
  seedFleetData,
  createAdminDriver,
  deleteDriver
} = require("../controllers/adminController");

// Fast seed Maharashtra fleet data
router.post(
  "/seed-fleet",
  protect,
  authorizeRoles("admin"),
  seedFleetData
);

// Get pending driver requests
router.get(
  "/pending-drivers",
  protect,
  authorizeRoles("admin"),
  getPendingDrivers
);

// Get all driver accounts
router.get(
  "/drivers",
  protect,
  authorizeRoles("admin"),
  getAllDrivers
);

// Admin directly creates and authorizes a driver account
router.post(
  "/drivers",
  protect,
  authorizeRoles("admin"),
  createAdminDriver
);

// Approve or reject a driver
router.patch(
  "/drivers/:driverId/approval",
  protect,
  authorizeRoles("admin"),
  updateDriverApproval
);

// Delete / remove a driver
router.delete(
  "/drivers/:driverId",
  protect,
  authorizeRoles("admin"),
  deleteDriver
);

// Get fleet analytics & KPI summary
router.get(
  "/analytics",
  protect,
  authorizeRoles("admin"),
  getFleetAnalytics
);

module.exports = router;
