const express = require("express");
const router = express.Router();

// Import room controller functions
const {
    createRoom,
    getMyRooms,
    getRoomById,
    updateRoom,
    deleteRoom,
} = require("../controllers/room.controller");

// Import authentication and role middleware
const protect = require("../middleware/auth.middleware");
const authorizeRoles = require("../middleware/role.middleware");

// All room routes require owner authentication
router.use(protect, authorizeRoles("owner"));

// Create a new room
router.post("/", createRoom);

// Get all rooms belonging to the logged-in owner
router.get("/", getMyRooms);

// Get a single room by ID
router.get("/:id", getRoomById);

// Update room details
router.put("/:id", updateRoom);

// Delete a room
router.delete("/:id", deleteRoom);

module.exports = router;