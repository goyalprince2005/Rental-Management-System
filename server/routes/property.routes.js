const express = require("express");

const router = express.Router();

// Import property controllers
const {
    createProperty,
    getMyProperties,
    getPropertyById,
    updateProperty,
    deleteProperty,
} = require("../controllers/property.controller");

// Import authentication middleware
const protect = require("../middleware/auth.middleware");

// Import role authorization middleware
const authorizeRoles = require("../middleware/role.middleware");

// All property routes require owner authentication
router.use(protect, authorizeRoles("owner"));

// Create a new property
router.post("/", createProperty);

// Get all properties belonging to logged-in owner
router.get("/", getMyProperties);

// Get a single property
router.get("/:id", getPropertyById);

// Update property
router.put("/:id", updateProperty);

// Delete property
router.delete("/:id", deleteProperty);

module.exports = router;