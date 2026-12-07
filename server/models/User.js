
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true
    },

    role: {
      type: String,
      enum: ["passenger", "driver", "admin"],
      default: "passenger"
    },

    approvalStatus: {
      type: String,
      enum: ["not_required", "pending", "approved", "rejected"],
      default: "not_required"
    },

    passengerType: {
      type: String,
      enum: ["daily", "occasional"],
      default: "daily"
    },

    savedRoutes: [
      {
        label: { type: String, default: "My Daily Commute" },
        sourceStop: { type: String, required: true },
        destinationStop: { type: String, required: true }
      }
    ],

    commuterPass: {
      passNumber: { type: String },
      passType: { type: String, default: "Monthly All-Route Pass" },
      validUntil: { type: Date },
      status: { type: String, enum: ["active", "expired", "inactive"], default: "active" }
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("User", userSchema);
