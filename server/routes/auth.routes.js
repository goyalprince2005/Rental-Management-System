
const express = require("express");

const router = express.Router();

// Import authentication controllers
const {
    register,
    login,
    getMe,
} = require("../controllers/auth.controller");

// Import authentication middleware
const protect = require("../middleware/auth.middleware");

// Tenant registration route
router.post("/register", register);

// User login route
router.post("/login", login);

// Get currently logged-in user (Protected route)
router.get("/me", protect, getMe);

module.exports = router;
