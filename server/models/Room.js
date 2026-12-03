const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema({
    property: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Property",
        required: true,
    },

    roomNumber: {
        type: String,
        required: true,
        trim: true,
    },

    roomType: {
        type: String,
        trim: true,
    },

    rent: {
        type: Number,
        required: true,
        min: [0, "Rent cannot be negative"],
    },

    status: {
        type: String,
        enum: ["available", "occupied", "maintenance"],
        default: "available",
    },

    description: {
        type: String,
        trim: true,
    },
}, {
    timestamps: true,
});

// Prevent duplicate room numbers within the same property
roomSchema.index({ property: 1, roomNumber: 1 }, { unique: true });

const Room = mongoose.model("Room", roomSchema);

module.exports = Room;