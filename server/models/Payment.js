const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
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

    amount: {
        type: Number,
        required: true,
        min: [0.01, "Payment amount must be greater than zero"],
    },

    paymentDate: {
        type: Date,
        default: Date.now,
    },

    paymentForMonth: {
        type: String,
        required: true,
        match: [
            /^\d{4}-(0[1-9]|1[0-2])$/,
            "Payment month must be in YYYY-MM format",
        ],
    },

    paymentMethod: {
        type: String,
        enum: ["cash", "upi", "bank_transfer", "card"],
        default: "upi",
    },

    status: {
        type: String,
        enum: ["pending", "paid", "failed"],
        default: "pending",
    },

    transactionId: {
        type: String,
        trim: true,
    },
}, {
    timestamps: true,
});

// Prevent duplicate payment records for the same tenant and month
paymentSchema.index({ tenant: 1, paymentForMonth: 1 }, { unique: true });

const Payment = mongoose.model("Payment", paymentSchema);

module.exports = Payment;