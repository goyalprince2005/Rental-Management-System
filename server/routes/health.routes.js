const express = require("express");

const router = express.Router();

// Health check API
router.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        status: "Server is healthy",
        timestamp: new Date(),
    });
});

module.exports = router;