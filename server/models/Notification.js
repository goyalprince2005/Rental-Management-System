const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },

    title: {
        type: String,
        required: true,
        trim: true,
    },

    message: {
        type: String,
        required: true,
        trim: true,
    },

    type: {
        type: String,
        enum: [
            "payment",
            "maintenance",
            "property",
            "announcement",
            "general",
        ],
        default: "general",
    },

    isRead: {
        type: Boolean,
        default: false,
    },

    relatedId: {
        type: mongoose.Schema.Types.ObjectId,
    },

}, {
    timestamps: true,
});

const Notification = mongoose.model(
    "Notification",
    notificationSchema
);

module.exports = Notification;