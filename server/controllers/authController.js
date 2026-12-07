
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ==========================================
// REGISTER USER
// Passengers are activated immediately.
// Drivers are registered with pending approval.
// Public registration can never create admin accounts.
// ==========================================
const registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required."
      });
    }

    if (!["passenger", "driver"].includes(role || "passenger")) {
      return res.status(400).json({
        message: "Invalid registration role."
      });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({
        message: "Name must contain at least 2 characters."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters long."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const selectedRole = role || "passenger";

    const approvalStatus =
      selectedRole === "driver" ? "pending" : "not_required";

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: selectedRole,
      approvalStatus
    });

    const message =
      selectedRole === "driver"
        ? "Driver registration submitted. Please wait for admin approval before logging in."
        : "Registration successful. You can now log in.";

    return res.status(201).json({
      message,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        approvalStatus: user.approvalStatus
      }
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    return res.status(500).json({
      message: "Server error during registration."
    });
  }
};

// ==========================================
// LOGIN USER
// Pending and rejected drivers cannot log in.
// ==========================================
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required."
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing from server environment.");

      return res.status(500).json({
        message: "Authentication configuration error."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    if (
      user.role === "driver" &&
      user.approvalStatus !== "approved"
    ) {
      if (user.approvalStatus === "rejected") {
        return res.status(403).json({
          message: "Your driver registration was rejected. Please contact the administrator."
        });
      }

      return res.status(403).json({
        message: "Your driver registration is pending admin approval."
      });
    }

    const token = jwt.sign(
      {
        id: user._id.toString(),
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d"
      }
    );

    return res.status(200).json({
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        approvalStatus: user.approvalStatus
      }
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      message: "Server error during login."
    });
  }
};

module.exports = {
  registerUser,
  loginUser
};
