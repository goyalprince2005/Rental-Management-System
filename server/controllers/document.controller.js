const mongoose = require("mongoose");

const Document = require("../models/Document");
const Tenant = require("../models/Tenant");
const Property = require("../models/Property");

// Helper: Validate MongoDB ObjectId
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper: Populate document details
const populateDocument = (query) => {
    return query
        .populate("tenant", "user room property status")
        .populate("property", "propertyName address")
        .populate("uploadedBy", "name email role");
};


// 1. Upload Document
// Tenant can upload a document for their active tenancy
const uploadDocument = async(req, res) => {
    try {
        const {
            documentName,
            documentType,
            fileUrl,
            fileType,
            description,
        } = req.body;

        if (!documentName || !fileUrl) {
            return res.status(400).json({
                success: false,
                message: "Document name and file URL are required",
            });
        }

        // Find tenant's active tenancy
        const tenant = await Tenant.findOne({
            user: req.user.id,
            status: "active",
        });

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: "Active tenancy not found",
            });
        }

        const document = await Document.create({
            tenant: tenant._id,
            property: tenant.property,
            uploadedBy: req.user.id,
            documentName,
            documentType,
            fileUrl,
            fileType,
            description,
            verificationStatus: "pending",
        });

        const populatedDocument = await populateDocument(
            Document.findById(document._id)
        );

        return res.status(201).json({
            success: true,
            message: "Document uploaded successfully",
            data: populatedDocument,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to upload document",
            error: error.message,
        });
    }
};


// 2. Get My Documents
// Tenant can see only their own documents
const getMyDocuments = async(req, res) => {
    try {
        const tenantRecords = await Tenant.find({
            user: req.user.id,
        }).select("_id");

        const tenantIds = tenantRecords.map(
            (tenant) => tenant._id
        );

        const documents = await populateDocument(
            Document.find({
                tenant: { $in: tenantIds },
            }).sort({ createdAt: -1 })
        );

        return res.status(200).json({
            success: true,
            count: documents.length,
            data: documents,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch your documents",
            error: error.message,
        });
    }
};


// 3. Get Owner Documents
// Owner can see documents belonging to their properties
const getOwnerDocuments = async(req, res) => {
    try {
        const properties = await Property.find({
            owner: req.user.id,
        }).select("_id");

        const propertyIds = properties.map(
            (property) => property._id
        );

        const documents = await populateDocument(
            Document.find({
                property: { $in: propertyIds },
            }).sort({ createdAt: -1 })
        );

        return res.status(200).json({
            success: true,
            count: documents.length,
            data: documents,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch property documents",
            error: error.message,
        });
    }
};


// 4. Get Document By ID
// Tenant can access own document; owner can access own property's document
const getDocumentById = async(req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID",
            });
        }

        const document = await populateDocument(
            Document.findById(id)
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found",
            });
        }

        // Tenant authorization
        if (req.user.role === "tenant") {
            const tenant = await Tenant.findOne({
                _id: document.tenant ?
                    document.tenant._id :
                    null,
                user: req.user.id,
            });

            if (!tenant) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to access this document",
                });
            }
        }

        // Owner authorization
        else if (req.user.role === "owner") {
            const property = await Property.findOne({
                _id: document.property ?
                    document.property._id :
                    null,
                owner: req.user.id,
            });

            if (!property) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to access this document",
                });
            }
        }


        return res.status(200).json({
            success: true,
            data: document,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch document",
            error: error.message,
        });
    }
};


// 5. Update Document
// Owner can approve/reject and add remarks
const updateDocument = async(req, res) => {
    try {
        const { id } = req.params;
        const { verificationStatus, ownerRemarks } = req.body;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID",
            });
        }

        const allowedStatuses = [
            "pending",
            "approved",
            "rejected",
        ];

        if (
            verificationStatus !== undefined &&
            !allowedStatuses.includes(verificationStatus)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid verification status",
            });
        }

        if (
            verificationStatus === undefined &&
            ownerRemarks === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide verification status or owner remarks",
            });
        }

        const document = await Document.findById(id);

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found",
            });
        }

        // Verify that document belongs to owner's property
        const property = await Property.findOne({
            _id: document.property,
            owner: req.user.id,
        });

        if (!property) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update this document",
            });
        }

        if (verificationStatus !== undefined) {
            document.verificationStatus = verificationStatus;
        }

        if (ownerRemarks !== undefined) {
            document.ownerRemarks = ownerRemarks;
        }

        await document.save();

        const updatedDocument = await populateDocument(
            Document.findById(document._id)
        );

        return res.status(200).json({
            success: true,
            message: "Document updated successfully",
            data: updatedDocument,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to update document",
            error: error.message,
        });
    }
};


// 6. Delete Document
// Owner can delete documents belonging to their properties
const deleteDocument = async(req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID",
            });
        }

        const document = await Document.findById(id);

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found",
            });
        }

        const property = await Property.findOne({
            _id: document.property,
            owner: req.user.id,
        });

        if (!property) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to delete this document",
            });
        }

        await document.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Document deleted successfully",
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to delete document",
            error: error.message,
        });
    }
};


// Export controller functions
module.exports = {
    uploadDocument,
    getMyDocuments,
    getOwnerDocuments,
    getDocumentById,
    updateDocument,
    deleteDocument,
};