const mongoose = require("mongoose");

const maintenanceSchema = new mongoose.Schema({
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Tenant",
        required: [true, "Tenant ID is required."],
    },

    property: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Property",
        required: [true, "Property ID is required."],
    },

    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Room",
        required: [true, "Room ID is required."],
    },

    title: {
        type: String,
        required: [true, "Maintenance title is required."],
        trim: true,
        minlength: [3, "Title must contain at least 3 characters."],
        maxlength: [100, "Title cannot exceed 100 characters."],
    },

    description: {
        type: String,
        required: [true, "Description is required."],
        trim: true,
        minlength: [
            10,
            "Description must contain at least 10 characters.",
        ],
        maxlength: [
            1000,
            "Description cannot exceed 1000 characters.",
        ],
    },

    category: {
        type: String,
        enum: {
            values: [
                "electrical",
                "plumbing",
                "cleaning",
                "furniture",
                "other",
            ],
            message: "Invalid maintenance category.",
        },
        default: "other",
    },

    priority: {
        type: String,
        enum: {
            values: ["low", "medium", "high", "urgent"],
            message: "Invalid maintenance priority.",
        },
        default: "medium",
    },

    status: {
        type: String,
        enum: {
            values: [
                "pending",
                "in_progress",
                "resolved",
                "rejected",
            ],
            message: "Invalid maintenance status.",
        },
        default: "pending",
    },

    ownerResponse: {
        type: String,
        trim: true,
        maxlength: [
            1000,
            "Owner response cannot exceed 1000 characters.",
        ],
    },

    resolvedAt: {
        type: Date,
        validate: {
            validator: function(value) {
                return !value || value <= new Date();
            },
            message: "Resolution date cannot be in the future.",
        },
    },
}, {
    timestamps: true,
});

// Tenant-side maintenance queries
maintenanceSchema.index({
    tenant: 1,
    status: 1,
    createdAt: -1,
});

// Owner-side maintenance queries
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