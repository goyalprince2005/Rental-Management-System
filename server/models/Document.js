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

const Document = mongoose.model("Document", documentSchema);

module.exports = Document;