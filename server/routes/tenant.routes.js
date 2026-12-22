const express = require("express");
const router = express.Router();

// Import tenant controller functions
const {
    createTenant,
    getMyTenants,
    getTenantById,
    updateTenant,
    deleteTenant,
} = require("../controllers/tenant.controller");

// Import middleware
const protect = require("../middleware/auth.middleware");
const authorizeRoles = require("../middleware/role.middleware");

// Authentication and owner authorization
router.use(protect, authorizeRoles("owner"));

// Tenant API routes
router.post("/", createTenant);
router.get("/", getMyTenants);
router.get("/:id", getTenantById);
router.put("/:id", updateTenant);
router.delete("/:id", deleteTenant);

module.exports = router;