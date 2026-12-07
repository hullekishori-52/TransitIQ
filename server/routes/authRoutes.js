
const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser
} = require("../controllers/authController");

// Register a new passenger
router.post("/register", registerUser);

// Login for admin, driver, and passenger
router.post("/login", loginUser);

module.exports = router;
