const express = require("express");
const router = express.Router();

const {
    createMaintenance,
    getMyMaintenance,
    getOwnerMaintenance,
    getMaintenanceById,
    updateMaintenance,
    deleteMaintenance,
} = require("../controllers/maintenance.controller");

const protect = require("../middleware/auth.middleware");
const authorizeRoles = require("../middleware/role.middleware");

// Tenant submits a maintenance complaint
router.post(
    "/",
    protect,
    authorizeRoles("tenant"),
    createMaintenance
);

// Tenant views their own complaints
router.get(
    "/my",
    protect,
    authorizeRoles("tenant"),
    getMyMaintenance
);

// Owner views complaints for their properties
router.get(
    "/owner",
    protect,
    authorizeRoles("owner"),
    getOwnerMaintenance
);

// Tenant or owner views a specific complaint
router.get(
    "/:id",
    protect,
    authorizeRoles("tenant", "owner"),
    getMaintenanceById
);

// Owner updates a complaint
router.put(
    "/:id",
    protect,
    authorizeRoles("owner"),
    updateMaintenance
);

// Owner deletes a complaint
router.delete(
    "/:id",
    protect,
    authorizeRoles("owner"),
    deleteMaintenance
);

module.exports = router;