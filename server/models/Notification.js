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
        minlength: [3, "Title must contain at least 3 characters"],
    },

    message: {
        type: String,
        required: true,
        trim: true,
        minlength: [5, "Message must contain at least 5 characters"],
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

// Improve unread notification queries
notificationSchema.index({
    recipient: 1,
    isRead: 1,
    createdAt: -1,
});

const Notification = mongoose.model(
    "Notification",
    notificationSchema
);

module.exports = Notification;