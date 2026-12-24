const mongoose = require("mongoose");

const Maintenance = require("../models/Maintenance");
const Tenant = require("../models/Tenant");
const Property = require("../models/Property");

// Validate MongoDB ObjectId
const isValidId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

// Populate maintenance details
const populateMaintenance = (query) => {
    return query
        .populate({
            path: "tenant",
            select: "user room property moveInDate moveOutDate status",
            populate: {
                path: "user",
                select: "name email phone",
            },
        })
        .populate("property", "propertyName address")
        .populate("room", "roomNumber roomType rent");
};

// Get property IDs belonging to logged-in owner
const getOwnerPropertyIds = async(ownerId) => {
    const properties = await Property.find({
        owner: ownerId,
    }).select("_id");

    return properties.map((property) => property._id);
};

// 1. Tenant creates maintenance complaint
const createMaintenance = async(req, res) => {
    try {
        const {
            title,
            description,
            category,
            priority,
        } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                success: false,
                message: "Title and description are required.",
            });
        }

        if (
            typeof title !== "string" ||
            typeof description !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Title and description must be strings.",
            });
        }

        if (title.trim().length < 3) {
            return res.status(400).json({
                success: false,
                message: "Title must contain at least 3 characters.",
            });
        }

        if (description.trim().length < 10) {
            return res.status(400).json({
                success: false,
                message: "Description must contain at least 10 characters.",
            });
        }

        // Find active tenancy of logged-in tenant
        const tenant = await Tenant.findOne({
            user: req.user.id,
            status: "active",
        });

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: "No active tenancy found for this user.",
            });
        }

        // Create maintenance complaint
        const maintenance = await Maintenance.create({
            tenant: tenant._id,
            property: tenant.property,
            room: tenant.room,
            title: title.trim(),
            description: description.trim(),
            category: category || "other",
            priority: priority || "medium",
        });

        const populatedMaintenance = await populateMaintenance(
            Maintenance.findById(maintenance._id)
        );

        return res.status(201).json({
            success: true,
            message: "Maintenance complaint submitted successfully.",
            maintenance: populatedMaintenance,
        });

    } catch (error) {
        console.error("Create maintenance error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error while submitting maintenance complaint.",
        });
    }
};

// 2. Tenant views own maintenance complaints
const getMyMaintenance = async(req, res) => {
    try {
        const tenants = await Tenant.find({
            user: req.user.id,
        }).select("_id");

        const tenantIds = tenants.map((tenant) => tenant._id);

        const maintenance = await populateMaintenance(
            Maintenance.find({
                tenant: { $in: tenantIds },
            }).sort({ createdAt: -1 })
        );

        return res.status(200).json({
            success: true,
            count: maintenance.length,
            maintenance,
        });

    } catch (error) {
        console.error("Get my maintenance error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while fetching maintenance complaints.",
        });
    }
};

// 3. Owner views all maintenance complaints for their properties
const getOwnerMaintenance = async(req, res) => {
    try {
        const propertyIds = await getOwnerPropertyIds(req.user.id);

        const maintenance = await populateMaintenance(
            Maintenance.find({
                property: { $in: propertyIds },
            }).sort({ createdAt: -1 })
        );

        return res.status(200).json({
            success: true,
            count: maintenance.length,
            maintenance,
        });

    } catch (error) {
        console.error("Get owner maintenance error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while fetching owner maintenance complaints.",
        });
    }
};

// 4. Get maintenance complaint by ID
const getMaintenanceById = async(req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid maintenance ID.",
            });
        }

        const maintenance = await populateMaintenance(
            Maintenance.findById(id)
        );

        if (!maintenance) {
            return res.status(404).json({
                success: false,
                message: "Maintenance complaint not found.",
            });
        }

        // Tenant can only view their own complaint
        if (req.user.role === "tenant") {
            const tenant = await Tenant.findOne({
                _id: maintenance.tenant._id,
                user: req.user.id,
            });

            if (!tenant) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to view this complaint.",
                });
            }
        }

        // Owner can only view complaints belonging to their properties
        if (req.user.role === "owner") {
            const property = await Property.findOne({
                _id: maintenance.property._id,
                owner: req.user.id,
            });

            if (!property) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to view this complaint.",
                });
            }
        }

        return res.status(200).json({
            success: true,
            maintenance,
        });

    } catch (error) {
        console.error("Get maintenance by ID error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while fetching maintenance complaint.",
        });
    }
};

// 5. Owner updates maintenance complaint
const updateMaintenance = async(req, res) => {
    try {
        const { id } = req.params;

        const {
            status,
            priority,
            ownerResponse,
        } = req.body;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid maintenance ID.",
            });
        }

        if (
            status === undefined &&
            priority === undefined &&
            ownerResponse === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one field to update.",
            });
        }

        const propertyIds = await getOwnerPropertyIds(req.user.id);

        const maintenance = await Maintenance.findOne({
            _id: id,
            property: { $in: propertyIds },
        });

        if (!maintenance) {
            return res.status(404).json({
                success: false,
                message: "Maintenance complaint not found or access denied.",
            });
        }

        const allowedStatuses = [
            "pending",
            "in_progress",
            "resolved",
            "rejected",
        ];

        const allowedPriorities = [
            "low",
            "medium",
            "high",
            "urgent",
        ];

        if (
            status !== undefined &&
            !allowedStatuses.includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid maintenance status.",
            });
        }

        if (
            priority !== undefined &&
            !allowedPriorities.includes(priority)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid maintenance priority.",
            });
        }

        if (
            ownerResponse !== undefined &&
            typeof ownerResponse !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Owner response must be a string.",
            });
        }

        if (
            typeof ownerResponse === "string" &&
            ownerResponse.trim().length > 1000
        ) {
            return res.status(400).json({
                success: false,
                message: "Owner response cannot exceed 1000 characters.",
            });
        }

        if (status !== undefined) {
            maintenance.status = status;

            if (status === "resolved") {
                maintenance.resolvedAt = new Date();
            } else {
                maintenance.resolvedAt = undefined;
            }
        }

        if (priority !== undefined) {
            maintenance.priority = priority;
        }

        if (ownerResponse !== undefined) {
            maintenance.ownerResponse = ownerResponse.trim();
        }

        await maintenance.save();

        const updatedMaintenance = await populateMaintenance(
            Maintenance.findById(maintenance._id)
        );

        return res.status(200).json({
            success: true,
            message: "Maintenance complaint updated successfully.",
            maintenance: updatedMaintenance,
        });

    } catch (error) {
        console.error("Update maintenance error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error while updating maintenance complaint.",
        });
    }
};

// 6. Owner deletes maintenance complaint
const deleteMaintenance = async(req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid maintenance ID.",
            });
        }

        const propertyIds = await getOwnerPropertyIds(req.user.id);

        const maintenance = await Maintenance.findOneAndDelete({
            _id: id,
            property: { $in: propertyIds },
        });

        if (!maintenance) {
            return res.status(404).json({
                success: false,
                message: "Maintenance complaint not found or access denied.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Maintenance complaint deleted successfully.",
        });

    } catch (error) {
        console.error("Delete maintenance error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while deleting maintenance complaint.",
        });
    }
};

module.exports = {
    createMaintenance,
    getMyMaintenance,
    getOwnerMaintenance,
    getMaintenanceById,
    updateMaintenance,
    deleteMaintenance,
};