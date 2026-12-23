const express = require("express");
const router = express.Router();

// Import payment controller functions
const {
    createPayment,
    getMyPayments,
    getPaymentById,
    updatePayment,
    deletePayment,
} = require("../controllers/payment.controller");

// Import authentication middleware
const protect = require("../middleware/auth.middleware");

// Import role authorization middleware
const authorizeRoles = require("../middleware/role.middleware");

// Protect all payment routes
// Only authenticated owners can access these APIs
router.use(protect, authorizeRoles("owner"));

// Create payment
router.post("/", createPayment);

// Get all payments
router.get("/", getMyPayments);

// Get payment by ID
router.get("/:id", getPaymentById);

// Update payment
router.put("/:id", updatePayment);

// Delete payment
router.delete("/:id", deletePayment);

module.exports = router;