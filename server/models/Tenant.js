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
    },

    securityDeposit: {
        type: Number,
        default: 0,
    },

    rentAmount: {
        type: Number,
        required: true,
    },

    status: {
        type: String,
        enum: ["active", "inactive"],
        default: "active",
    },
}, {
    timestamps: true,
});

const Tenant = mongoose.model("Tenant", tenantSchema);

module.exports = Tenant;