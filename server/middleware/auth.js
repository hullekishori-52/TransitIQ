
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Verify login token
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Unauthorized: No token provided."
      });
    }

    const token = authHeader.split(" ")[1];

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "Authentication configuration error."
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "Unauthorized: User not found."
      });
    }

    // Block pending or rejected drivers
    if (
      user.role === "driver" &&
      user.approvalStatus !== "approved"
    ) {
      return res.status(403).json({
        message: "Driver account is not approved."
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Unauthorized: Invalid or expired token."
    });
  }
};

// Restrict access by role
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Forbidden: You do not have permission."
      });
    }

    next();
  };
};

module.exports = {
  protect,
  authorizeRoles
};
