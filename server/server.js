// Import required packages
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Import database connection
const connectDB = require("./config/db");

// Import routes
const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const propertyRoutes = require("./routes/property.routes");
const roomRoutes = require("./routes/room.routes");
const tenantRoutes = require("./routes/tenant.routes");
const paymentRoutes = require("./routes/payment.routes");
const maintenanceRoutes = require("./routes/maintenance.routes");
const documentRoutes = require("./routes/document.routes");

// Create Express application
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Port configuration
const PORT = process.env.PORT || 5000;

// Root route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Rental Management System Backend is running!",
    });
});

// Health check route
app.use("/api/health", healthRoutes);

// Authentication routes
app.use("/api/auth", authRoutes);

// Property management routes
app.use("/api/properties", propertyRoutes);

// Room management routes
app.use("/api/rooms", roomRoutes);

// Tenant management routes
app.use("/api/tenants", tenantRoutes);

// Payment management routes
app.use("/api/payments", paymentRoutes);

// Maintenance management routes
app.use("/api/maintenance", maintenanceRoutes);

// Document management routes
app.use("/api/documents", documentRoutes);

// Start server after database connection
const startServer = async() => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log(`URL: http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();