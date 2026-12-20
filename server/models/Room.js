const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema({
    // Property to which this room belongs
    property: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Property",
        required: true,
    },

    // Unique room number within a property
    roomNumber: {
        type: String,
        required: [true, "Room number is required."],
        trim: true,
    },

    // Type of room
    roomType: {
        type: String,
        trim: true,
    },

    // Monthly rent
    rent: {
        type: Number,
        required: true,
        min: [0, "Rent cannot be negative."],
    },

    // Current room status
    status: {
        type: String,
        enum: {
            values: ["available", "occupied", "maintenance"],
            message: "Invalid room status.",
        },
        default: "available",
    },

    // Additional room details
    description: {
        type: String,
        trim: true,
    },
}, {
    timestamps: true,
});

// Prevent duplicate room numbers within the same property
roomSchema.index({ property: 1, roomNumber: 1 }, { unique: true });

// Create Room model
const Room = mongoose.model("Room", roomSchema);

module.exports = Room;