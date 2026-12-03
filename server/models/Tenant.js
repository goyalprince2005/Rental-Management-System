const mongoose = require("mongoose");

const tenantSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },

    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Room",
        required: true,
    },

    property: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Property",
        required: true,
    },

    moveInDate: {
        type: Date,
        required: true,
    },

    moveOutDate: {
        type: Date,
        validate: {
            validator: function(value) {
                return !value || value > this.moveInDate;
            },
            message: "Move-out date must be after move-in date",
        },
    },

    securityDeposit: {
        type: Number,
        default: 0,
        min: [0, "Security deposit cannot be negative"],
    },

    rentAmount: {
        type: Number,
        required: true,
        min: [0, "Rent amount cannot be negative"],
    },

    status: {
        type: String,
        enum: ["active", "inactive"],
        default: "active",
    },
}, {
    timestamps: true,
});

// Only one active tenant can occupy a room
tenantSchema.index({ room: 1 }, {
    unique: true,
    partialFilterExpression: { status: "active" },
});

const Tenant = mongoose.model("Tenant", tenantSchema);

module.exports = Tenant;