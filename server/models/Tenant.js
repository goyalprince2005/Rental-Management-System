const mongoose = require("mongoose");

const tenantSchema = new mongoose.Schema({
    // User account linked to this tenant
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },

    // Room assigned to the tenant
    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Room",
        required: true,
    },

    // Property where the tenant lives
    property: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Property",
        required: true,
    },

    // Tenant move-in date
    moveInDate: {
        type: Date,
        required: [true, "Move-in date is required."],
    },

    // Tenant move-out date
    moveOutDate: {
        type: Date,
        validate: {
            validator: function(value) {
                return !value || value > this.moveInDate;
            },
            message: "Move-out date must be after move-in date.",
        },
    },

    // Security deposit
    securityDeposit: {
        type: Number,
        default: 0,
        min: [0, "Security deposit cannot be negative."],
    },

    // Monthly rent amount
    rentAmount: {
        type: Number,
        required: [true, "Rent amount is required."],
        min: [0, "Rent amount cannot be negative."],
    },

    // Tenant account status
    status: {
        type: String,
        enum: {
            values: ["active", "inactive"],
            message: "Invalid tenant status.",
        },
        default: "active",
    },
}, {
    timestamps: true,
});

// Only one active tenant can occupy a room
tenantSchema.index({ room: 1 }, {
    unique: true,
    partialFilterExpression: {
        status: "active",
    },
});

// Create Tenant model
const Tenant = mongoose.model("Tenant", tenantSchema);

module.exports = Tenant;