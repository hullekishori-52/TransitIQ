
const mongoose = require("mongoose");

const stopSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    city: {
      type: String,
      required: true,
      trim: true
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
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual for stopName so both stop.name and stop.stopName resolve seamlessly
stopSchema.virtual("stopName").get(function () {
  return this.name;
});

stopSchema.virtual("stopName").set(function (val) {
  this.name = val;
});

module.exports = mongoose.model("Stop", stopSchema);
