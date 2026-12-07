
const Property = require("../models/Property");
const Room = require("../models/Room");
const Tenant = require("../models/Tenant");

// Create a new property
const createProperty = async (req, res) => {
    try {
        const {
            propertyName,
            propertyType,
            address,
            description,
        } = req.body;

        // Validate property name
        if (
            typeof propertyName !== "string" ||
            !propertyName.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Property name is required",
            });
        }

        // Validate address object
        if (
            !address ||
            typeof address !== "object" ||
            Array.isArray(address)
        ) {
            return res.status(400).json({
                success: false,
                message: "Property address is required",
            });
        }

        // Validate address fields
        const { street, city, state, pincode } = address;

        if (
            typeof street !== "string" || !street.trim() ||
            typeof city !== "string" || !city.trim() ||
            typeof state !== "string" || !state.trim() ||
            typeof pincode !== "string" || !pincode.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Complete property address is required",
            });
        }

        // Validate optional property type
        if (
            propertyType !== undefined &&
            typeof propertyType !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid property type",
            });
        }

        // Validate optional description
        if (
            description !== undefined &&
            typeof description !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid property description",
            });
        }

        // Create property
        const property = await Property.create({
            owner: req.user.id,
            propertyName: propertyName.trim(),

            // Trim optional fields without optional chaining
            propertyType: propertyType
                ? propertyType.trim()
                : undefined,

            address: {
                street: street.trim(),
                city: city.trim(),
                state: state.trim(),
                pincode: pincode.trim(),
            },

            description: description
                ? description.trim()
                : undefined,
        });

        return res.status(201).json({
            success: true,
            message: "Property created successfully",
            property,
        });

    } catch (error) {
        console.error("Create property error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to create property",
        });
    }
};


// Get all properties belonging to logged-in owner
const getMyProperties = async (req, res) => {
    try {
        const properties = await Property.find({
            owner: req.user.id,
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: properties.length,
            properties,
        });

    } catch (error) {
        console.error("Get properties error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch properties",
        });
    }
};


// Get a single property by ID
const getPropertyById = async (req, res) => {
    try {
        const { id } = req.params;

        const property = await Property.findOne({
            _id: id,
            owner: req.user.id,
        });

        if (!property) {
            return res.status(404).json({
                success: false,
                message: "Property not found",
            });
        }

        return res.status(200).json({
            success: true,
            property,
        });

    } catch (error) {
        console.error("Get property error:", error.message);

        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid property ID",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to fetch property",
        });
    }
};


// Update property details
const updateProperty = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            propertyName,
            propertyType,
            address,
            description,
        } = req.body;

        // Find property belonging to logged-in owner
        const property = await Property.findOne({
            _id: id,
            owner: req.user.id,
        });

        if (!property) {
            return res.status(404).json({
                success: false,
                message: "Property not found",
            });
        }

        // Update property name
        if (propertyName !== undefined) {
            if (
                typeof propertyName !== "string" ||
                !propertyName.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid property name",
                });
            }

            property.propertyName = propertyName.trim();
        }

        // Update property type
        if (propertyType !== undefined) {
            if (typeof propertyType !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid property type",
                });
            }

            property.propertyType = propertyType.trim();
        }

        // Update description
        if (description !== undefined) {
            if (typeof description !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid description",
                });
            }

            property.description = description.trim();
        }

        // Update address
        if (address !== undefined) {
            if (
                !address ||
                typeof address !== "object" ||
                Array.isArray(address)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid address",
                });
            }

            const addressFields = [
                "street",
                "city",
                "state",
                "pincode",
            ];

            for (const field of addressFields) {
                if (address[field] !== undefined) {
                    if (
                        typeof address[field] !== "string" ||
                        !address[field].trim()
                    ) {
                        return res.status(400).json({
                            success: false,
                            message: `Invalid address ${field}`,
                        });
                    }

                    property.address[field] = address[field].trim();
                }
            }
        }

        await property.save();

        return res.status(200).json({
            success: true,
            message: "Property updated successfully",
            property,
        });

    } catch (error) {
        console.error("Update property error:", error.message);

        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid property ID",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update property",
        });
    }
};


// Delete property
const deleteProperty = async (req, res) => {
    try {
        const { id } = req.params;

        // Find property belonging to logged-in owner
        const property = await Property.findOne({
            _id: id,
            owner: req.user.id,
        });

        if (!property) {
            return res.status(404).json({
                success: false,
                message: "Property not found",
            });
        }

        // Check whether rooms are linked
        const existingRoom = await Room.exists({
            property: id,
        });

        // Check whether tenants are linked
        const existingTenant = await Tenant.exists({
            property: id,
        });

        // Prevent deletion if related records exist
        if (existingRoom || existingTenant) {
            return res.status(409).json({
                success: false,
                message: "Cannot delete property while rooms or tenants are linked",
            });
        }

        await Property.findByIdAndDelete(id);

        return res.status(200).json({
            success: true,
            message: "Property deleted successfully",
        });

    } catch (error) {
        console.error("Delete property error:", error.message);

        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid property ID",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to delete property",
        });
    }
};


// Export property controllers
module.exports = {
    createProperty,
    getMyProperties,
    getPropertyById,
    updateProperty,
    deleteProperty,
};
