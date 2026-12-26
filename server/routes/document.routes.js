const express = require("express");
const router = express.Router();

const {
    uploadDocument,
    getMyDocuments,
    getOwnerDocuments,
    getDocumentById,
    updateDocument,
    deleteDocument,
} = require("../controllers/document.controller");

const protect = require("../middleware/auth.middleware");
const authorizeRoles = require("../middleware/role.middleware");

// Tenant routes

// Upload a document
router.post(
    "/",
    protect,
    authorizeRoles("tenant"),
    uploadDocument
);

// Get logged-in tenant's documents
router.get(
    "/my",
    protect,
    authorizeRoles("tenant"),
    getMyDocuments
);


// Owner routes

// Get documents belonging to owner's properties
router.get(
    "/owner",
    protect,
    authorizeRoles("owner"),
    getOwnerDocuments
);


// Common routes

// Get document by ID
router.get(
    "/:id",
    protect,
    authorizeRoles("tenant", "owner"),
    getDocumentById
);

// Update document verification status (owner only)
router.put(
    "/:id",
    protect,
    authorizeRoles("owner"),
    updateDocument
);

// Delete document (owner only)
router.delete(
    "/:id",
    protect,
    authorizeRoles("owner"),
    deleteDocument
);

module.exports = router;