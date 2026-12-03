const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema({
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Tenant",
    },

    property: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Property",
    },

    uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },

    documentName: {
        type: String,
        required: true,
        trim: true,
        minlength: [2, "Document name must contain at least 2 characters"],
    },

    documentType: {
        type: String,
        enum: [
            "rental_agreement",
            "identity_proof",
            "address_proof",
            "payment_receipt",
            "other",
        ],
        default: "other",
    },

    fileUrl: {
        type: String,
        required: true,
        trim: true,
        validate: {
            validator: function(value) {
                try {
                    const url = new URL(value);
                    return ["http:", "https:"].includes(url.protocol);
                } catch {
                    return false;
                }
            },
            message: "Please provide a valid HTTP or HTTPS file URL",
        },
    },

    fileType: {
        type: String,
        trim: true,
    },

    description: {
        type: String,
        trim: true,
    },
}, {
    timestamps: true,
});

// Improve tenant document queries
documentSchema.index({ tenant: 1, createdAt: -1 });

// Improve property document queries
documentSchema.index({ property: 1, createdAt: -1 });

const Document = mongoose.model("Document", documentSchema);

module.exports = Document;