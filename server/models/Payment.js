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
    },

    paymentDate: {
        type: Date,
        default: Date.now,
    },

    paymentForMonth: {
        type: String,
        required: true,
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

const Payment = mongoose.model("Payment", paymentSchema);

module.exports = Payment;