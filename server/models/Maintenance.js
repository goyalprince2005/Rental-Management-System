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
        minlength: [3, "Title must contain at least 3 characters"],
    },

    description: {
        type: String,
        required: true,
        trim: true,
        minlength: [10, "Description must contain at least 10 characters"],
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
        validate: {
            validator: function(value) {
                return !value || value <= new Date();
            },
            message: "Resolution date cannot be in the future",
        },
    },
}, {
    timestamps: true,
});

// Improve maintenance queries by tenant and status
maintenanceSchema.index({
    tenant: 1,
    status: 1,
    createdAt: -1,
});

// Improve owner-side property maintenance queries
maintenanceSchema.index({
    property: 1,
    status: 1,
    createdAt: -1,
});

const Maintenance = mongoose.model(
    "Maintenance",
    maintenanceSchema
);

module.exports = Maintenance;