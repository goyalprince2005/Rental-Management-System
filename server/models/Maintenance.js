const mongoose = require("mongoose");

const maintenanceSchema = new mongoose.Schema({
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Tenant",
        required: true,
    },

    property: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Property",
        required: true,
    },

    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Room",
        required: true,
    },

    title: {
        type: String,
        required: true,
        trim: true,
    },

    description: {
        type: String,
        required: true,
        trim: true,
    },

    category: {
        type: String,
        enum: [
            "electrical",
            "plumbing",
            "cleaning",
            "furniture",
            "other",
        ],
        default: "other",
    },

    priority: {
        type: String,
        enum: ["low", "medium", "high", "urgent"],
        default: "medium",
    },

    status: {
        type: String,
        enum: [
            "pending",
            "in_progress",
            "resolved",
            "rejected",
        ],
        default: "pending",
    },

    ownerResponse: {
        type: String,
        trim: true,
    },

    resolvedAt: {
        type: Date,
    },
}, {
    timestamps: true,
});

const Maintenance = mongoose.model(
    "Maintenance",
    maintenanceSchema
);

module.exports = Maintenance;