const express = require("express");

const router = express.Router();

// Import authentication controllers
const {
    register,
    login,
} = require("../controllers/auth.controller");

// Tenant registration route
router.post("/register", register);

// User login route
router.post("/login", login);

module.exports = router;