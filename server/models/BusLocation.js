
const mongoose = require("mongoose");

const busLocationSchema = new mongoose.Schema(
    {
        bus: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Bus",
            required: true,
            unique: true
        },
        driver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: false,
            default: null
        },
        latitude: {
            type: Number,
            required: true,
            min: -90,
            max: 90
        },
        longitude: {
            type: Number,
            required: true,
            min: -180,
            max: 180
        },
        speed: {
            type: Number,
            default: 0,
            min: 0
        },
        heading: {
            type: Number,
            default: 0,
            min: 0,
            max: 360
        },
        recordedAt: {
            type: Date,
            default: Date.now
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("BusLocation", busLocationSchema);
