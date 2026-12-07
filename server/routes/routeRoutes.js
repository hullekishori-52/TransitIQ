
const express = require("express");
const router = express.Router();
const Bus = require("../models/Bus");
const { protect } = require("../middleware/auth");

// Find buses for a source and destination
router.get("/search", protect, async (req, res) => {
    try {
        const { source, destination } = req.query;

        if (!source || !destination) {
            return res.status(400).json({
                message: "Source and destination are required"
            });
        }

        const buses = await Bus.find({
            status: "active",
            source: { $regex: `^${source.trim()}$`, $options: "i" },
            destination: {
                $regex: `^${destination.trim()}$`,
                $options: "i"
            }
        }).populate("driver", "name");

        return res.status(200).json({
            count: buses.length,
            buses
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to search buses",
            error: error.message
        });
    }
});

module.exports = router;
