const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
    // Tenant who made the payment
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Tenant",
        required: [true, "Tenant reference is required."],
    },

    // Property associated with payment
    property: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Property",
        required: [true, "Property reference is required."],
    },

    // Room associated with payment
    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Room",
        required: [true, "Room reference is required."],
    },

    // Payment amount
    amount: {
        type: Number,
        required: [true, "Payment amount is required."],
        min: [0.01, "Payment amount must be greater than zero."],
    },

    // Date when payment was made
    paymentDate: {
        type: Date,
        default: Date.now,
        validate: {
            validator: function(value) {
                return value instanceof Date &&
                    !Number.isNaN(value.getTime());
            },
            message: "Invalid payment date.",
        },
    },

    // Month for which rent is paid
    // Format: YYYY-MM
    paymentForMonth: {
        type: String,
        required: [true, "Payment month is required."],
        trim: true,
        match: [
            /^\d{4}-(0[1-9]|1[0-2])$/,
            "Payment month must be in YYYY-MM format.",
        ],
    },

    // Payment method
    paymentMethod: {
        type: String,
        enum: {
            values: ["cash", "upi", "bank_transfer", "card"],
            message: "Invalid payment method.",
        },
        default: "upi",
    },

    // Payment status
    status: {
        type: String,
        enum: {
            values: ["pending", "paid", "failed"],
            message: "Invalid payment status.",
        },
        default: "pending",
    },

    // Transaction reference ID
    transactionId: {
        type: String,
        trim: true,
        maxlength: [
            100,
            "Transaction ID cannot exceed 100 characters.",
        ],
    },
}, {
    timestamps: true,
});


// Prevent duplicate payment records
// for the same tenant and payment month
paymentSchema.index({
    tenant: 1,
    paymentForMonth: 1,
}, {
    unique: true,
});


// Additional indexes for payment filtering
paymentSchema.index({
    property: 1,
    paymentDate: -1,
});

paymentSchema.index({
    status: 1,
});


const Payment = mongoose.model("Payment", paymentSchema);

module.exports = Payment;