const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema({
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

    uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: [true, "Uploader ID is required."],
    },

    documentName: {
        type: String,
        required: [true, "Document name is required."],
        trim: true,
        minlength: [
            2,
            "Document name must contain at least 2 characters.",
        ],
        maxlength: [
            100,
            "Document name cannot exceed 100 characters.",
        ],
    },

    documentType: {
        type: String,
        enum: {
            values: [
                "rental_agreement",
                "identity_proof",
                "address_proof",
                "payment_receipt",
                "other",
            ],
            message: "Invalid document type.",
        },
        default: "other",
    },

    fileUrl: {
        type: String,
        required: [true, "File URL is required."],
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
            message: "Please provide a valid HTTP or HTTPS file URL.",
        },
    },

    fileType: {
        type: String,
        trim: true,
        maxlength: [
            100,
            "File type cannot exceed 100 characters.",
        ],
    },

    description: {
        type: String,
        trim: true,
        maxlength: [
            500,
            "Description cannot exceed 500 characters.",
        ],
    },

    verificationStatus: {
        type: String,
        enum: {
            values: ["pending", "approved", "rejected"],
            message: "Invalid document verification status.",
        },
        default: "pending",
    },

    ownerRemarks: {
        type: String,
        trim: true,
        maxlength: [
            500,
            "Owner remarks cannot exceed 500 characters.",
        ],
    },
}, {
    timestamps: true,
});

// Tenant-side document queries
documentSchema.index({
    tenant: 1,
    createdAt: -1,
});

// Owner-side property document queries
documentSchema.index({
    property: 1,
    createdAt: -1,
});

const Document = mongoose.model("Document", documentSchema);

module.exports = Document;