
const express = require("express");
const router = express.Router();

const {
    createBus,
    getAllBuses,
    getBusById,
    assignDriver,
    updateBus,
    deleteBus,
    registerDriverBus
} = require("../controllers/busController");

const {
    protect,
    authorizeRoles
} = require("../middleware/auth");

// Driver can register or bind their bus & route
router.post(
    "/driver-register",
    protect,
    authorizeRoles("driver"),
    registerDriverBus
);

// Admin can add a bus
router.post(
    "/",
    protect,
    authorizeRoles("admin"),
    createBus
);

// Admin can update a bus
router.put(
    "/:id",
    protect,
    authorizeRoles("admin"),
    updateBus
);

// Admin can delete a bus
router.delete(
    "/:id",
    protect,
    authorizeRoles("admin"),
    deleteBus
);

// Admin can assign a driver
router.put(
    "/:id/assign-driver",
    protect,
    authorizeRoles("admin"),
    assignDriver
);

// Logged-in users can view buses
router.get("/", protect, getAllBuses);
router.get("/:id", protect, getBusById);

module.exports = router;
