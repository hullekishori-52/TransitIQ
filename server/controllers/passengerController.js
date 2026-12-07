
const User = require("../models/User");

// Get logged-in passenger profile & preferences
const getPassengerProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "name email role passengerType savedRoutes commuterPass"
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Default mock pass if none exists
    let commuterPass = user.commuterPass;
    if (!commuterPass || !commuterPass.passNumber) {
      commuterPass = {
        passNumber: `TIQ-PASS-${user._id.toString().slice(-6).toUpperCase()}`,
        passType: "Monthly Unlimited City Pass",
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        status: "active"
      };
      user.commuterPass = commuterPass;
    }

    // Default saved route if none exists
    let savedRoutes = user.savedRoutes || [];
    if (savedRoutes.length === 0) {
      savedRoutes = [
        {
          label: "Daily College / Office Commute",
          sourceStop: "Vishrambag Circle",
          destinationStop: "Sangli CBS"
        }
      ];
      user.savedRoutes = savedRoutes;
    }

    await user.save();

    return res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        passengerType: user.passengerType || "daily",
        savedRoutes: user.savedRoutes,
        commuterPass: user.commuterPass
      }
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load passenger profile",
      error: error.message
    });
  }
};

// Update passenger preferences (mode toggle, saved routes)
const updatePassengerPreferences = async (req, res) => {
  try {
    const { passengerType, savedRoutes, commuterPass } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (passengerType && ["daily", "occasional"].includes(passengerType)) {
      user.passengerType = passengerType;
    }

    if (Array.isArray(savedRoutes)) {
      user.savedRoutes = savedRoutes;
    }

    if (commuterPass) {
      user.commuterPass = {
        ...user.commuterPass,
        ...commuterPass
      };
    }

    await user.save();

    return res.status(200).json({
      message: "Passenger preferences updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        passengerType: user.passengerType,
        savedRoutes: user.savedRoutes,
        commuterPass: user.commuterPass
      }
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update passenger preferences",
      error: error.message
    });
  }
};

// Generate a one-time casual travel digital ticket for sometime travelers
const generateSingleTicket = async (req, res) => {
  try {
    const { sourceStop, destinationStop, busNumber, fare } = req.body;

    if (!sourceStop || !destinationStop) {
      return res.status(400).json({
        message: "Source stop and destination stop are required"
      });
    }

    const ticketId = `TIQ-TKT-${Date.now().toString(36).toUpperCase()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    const ticket = {
      ticketId,
      passengerName: req.user.name,
      sourceStop,
      destinationStop,
      busNumber: busNumber || "Any Active Transit Bus",
      fare: fare || 25,
      issuedAt: new Date(),
      expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000), // valid for 4 hours
      status: "Valid for Single Journey",
      qrPayload: JSON.stringify({
        tkt: ticketId,
        user: req.user.id,
        src: sourceStop,
        dst: destinationStop,
        fare: fare || 25
      })
    };

    return res.status(201).json({
      message: "Single-journey ticket issued successfully",
      ticket
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to generate ticket",
      error: error.message
    });
  }
};

module.exports = {
  getPassengerProfile,
  updatePassengerPreferences,
  generateSingleTicket
};
