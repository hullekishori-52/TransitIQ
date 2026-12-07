  const express = require("express");
  const cors = require("cors");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

  const connectDB = require("./config/db");
  const authRoutes = require("./routes/authRoutes");
  const {protect,authorizeRoles} = require("./middleware/auth");

  const busRoutes = require("./routes/busRoutes");
  const locationRoutes = require("./routes/locationRoutes");
  const adminRoutes = require("./routes/adminRoutes");
  const routeRoutes = require("./routes/routeRoutes");
  const stopRoutes = require("./routes/stopRoutes");
  const nearbyStopRoutes = require("./routes/nearbyStopRoutes");
  const passengerRoutes = require("./routes/passengerRoutes");

  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());

  app.use("/api/auth", authRoutes);

  app.use("/api/buses", busRoutes);

  app.use("/api/location", locationRoutes);

  app.use("/api/admin", adminRoutes);

  app.use("/api/routes", routeRoutes);

  app.use("/api/stops", stopRoutes);

  app.use("/api/nearby-stops", nearbyStopRoutes);

  app.use("/api/passenger", passengerRoutes);

  // Connect MongoDB
  connectDB();

  // Test API
  app.get("/", (req, res) => {
      res.json({
          message: "TransitIQ Backend is running successfully!"
      });
  });

  app.get("/api/auth/me", protect, (req, res) => {
    res.status(200).json({
      message: "Authentication successful",
      user: req.user
    });
  });

  // Passenger-only route
  app.get("/api/passenger/dashboard",protect,authorizeRoles("passenger"),(req, res) => {
      res.json({
        message: "Welcome to the Passenger Dashboard"
      });
    }
  );

  // Driver-only route
  app.get("/api/driver/dashboard",protect,authorizeRoles("driver"),(req, res) => {
      res.json({
        message: "Welcome to the Driver Dashboard"
      });
    }
  );

  // Admin-only route
  app.get("/api/admin/dashboard",protect,authorizeRoles("admin"),(req, res) => {
      res.json({
        message: "Welcome to the Admin Dashboard"
      });
    }
  );

  // Start server
  const PORT = process.env.PORT || 5001;

  app.listen(PORT, () => {
      console.log(`TransitIQ server running on port ${PORT}`);
  });