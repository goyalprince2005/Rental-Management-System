const mongoose = require("mongoose");

const Room = require("../models/Room");
const Property = require("../models/Property");
const Tenant = require("../models/Tenant");
const Payment = require("../models/Payment");
const Maintenance = require("../models/Maintenance");

// Helper: Validate MongoDB ObjectId
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper: Check property ownership
const findOwnedProperty = async(propertyId, ownerId) => {
    return Property.findOne({
        _id: propertyId,
        owner: ownerId,
    });
};


// 1. Create Room
const createRoom = async(req, res) => {
    try {
        const {
            property,
            roomNumber,
            roomType,
            rent,
            status,
            description,
        } = req.body;

        // Validate required fields
        if (!property ||
            typeof roomNumber !== "string" ||
            !roomNumber.trim() ||
            rent === undefined ||
            rent === null ||
            rent === ""
        ) {
            return res.status(400).json({
                success: false,
                message: "Property, room number and rent are required.",
            });
        }

        // Validate property ID
        if (!isValidId(property)) {
            return res.status(400).json({
                success: false,
                message: "Invalid property ID.",
            });
        }

        // Validate rent
        const roomRent = Number(rent);

        if (!Number.isFinite(roomRent) || roomRent < 0) {
            return res.status(400).json({
                success: false,
                message: "Rent must be a valid non-negative number.",
            });
        }

        // Validate optional fields
        if (
            (roomType !== undefined && typeof roomType !== "string") ||
            (description !== undefined && typeof description !== "string")
        ) {
            return res.status(400).json({
                success: false,
                message: "Room type and description must be strings.",
            });
        }

        // Validate room status
        const allowedStatuses = [
            "available",
            "occupied",
            "maintenance",
        ];

        if (
            status !== undefined &&
            !allowedStatuses.includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid room status.",
            });
        }

        // Check property ownership
        const ownedProperty = await findOwnedProperty(
            property,
            req.user.id
        );

        if (!ownedProperty) {
            return res.status(404).json({
                success: false,
                message: "Property not found or access denied.",
            });
        }

        // Create room
        const room = await Room.create({
            property: property,
            roomNumber: roomNumber.trim(),
            roomType: roomType !== undefined ? roomType.trim() : undefined,
            rent: roomRent,
            status: status || "available",
            description: description !== undefined ? description.trim() : undefined,
        });

        return res.status(201).json({
            success: true,
            message: "Room created successfully.",
            room: room,
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This room number already exists in this property.",
            });
        }

        console.error("CREATE ROOM ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create room.",
        });
    }
};


// 2. Get All Rooms Of Logged-in Owner
const getMyRooms = async(req, res) => {
    try {
        const properties = await Property.find({
            owner: req.user.id,
        }).select("_id");

        const propertyIds = properties.map(
            (property) => property._id
        );

        const rooms = await Room.find({
                property: { $in: propertyIds },
            })
            .populate("property", "propertyName address")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: rooms.length,
            rooms: rooms,
        });

    } catch (error) {
        console.error("GET ROOMS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch rooms.",
        });
    }
};


// 3. Get Single Room By ID
const getRoomById = async(req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid room ID.",
            });
        }

        const room = await Room.findById(id).populate({
            path: "property",
            select: "propertyName address owner",
        });

        if (!room || !room.property) {
            return res.status(404).json({
                success: false,
                message: "Room not found.",
            });
        }

        // Check property ownership
        if (room.property.owner.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to access this room.",
            });
        }

        return res.status(200).json({
            success: true,
            room: room,
        });

    } catch (error) {
        console.error("GET ROOM ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch room.",
        });
    }
};


// 4. Update Room
const updateRoom = async(req, res) => {
    try {
        const { id } = req.params;

        const {
            roomNumber,
            roomType,
            rent,
            status,
            description,
        } = req.body;

        // Validate room ID
        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid room ID.",
            });
        }

        const room = await Room.findById(id).populate({
            path: "property",
            select: "owner",
        });

        if (!room || !room.property) {
            return res.status(404).json({
                success: false,
                message: "Room not found.",
            });
        }

        // Check property ownership
        if (room.property.owner.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to update this room.",
            });
        }

        // Validate and update room number
        if (roomNumber !== undefined) {
            if (
                typeof roomNumber !== "string" ||
                !roomNumber.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Room number cannot be empty.",
                });
            }

            room.roomNumber = roomNumber.trim();
        }

        // Validate and update room type
        if (roomType !== undefined) {
            if (typeof roomType !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Room type must be a string.",
                });
            }

            room.roomType = roomType.trim();
        }

        // Validate and update rent
        if (rent !== undefined) {
            const roomRent = Number(rent);

            if (
                rent === null ||
                rent === "" ||
                !Number.isFinite(roomRent) ||
                roomRent < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Rent must be a valid non-negative number.",
                });
            }

            room.rent = roomRent;
        }

        // Validate and update status
        if (status !== undefined) {
            const allowedStatuses = [
                "available",
                "occupied",
                "maintenance",
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid room status.",
                });
            }

            room.status = status;
        }

        // Validate and update description
        if (description !== undefined) {
            if (typeof description !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Description must be a string.",
                });
            }

            room.description = description.trim();
        }

        await room.save();

        return res.status(200).json({
            success: true,
            message: "Room updated successfully.",
            room: room,
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This room number already exists in this property.",
            });
        }

        console.error("UPDATE ROOM ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update room.",
        });
    }
};


// 5. Delete Room
const deleteRoom = async(req, res) => {
    try {
        const { id } = req.params;

        // Validate room ID
        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid room ID.",
            });
        }

        const room = await Room.findById(id).populate({
            path: "property",
            select: "owner",
        });

        if (!room || !room.property) {
            return res.status(404).json({
                success: false,
                message: "Room not found.",
            });
        }

        // Check property ownership
        if (room.property.owner.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to delete this room.",
            });
        }

        // Check related records before deletion
        const [
            tenantExists,
            paymentExists,
            maintenanceExists,
        ] = await Promise.all([
            Tenant.exists({ room: id }),
            Payment.exists({ room: id }),
            Maintenance.exists({ room: id }),
        ]);

        if (
            tenantExists ||
            paymentExists ||
            maintenanceExists
        ) {
            return res.status(409).json({
                success: false,
                message: "Room cannot be deleted because related tenant, payment or maintenance records exist.",
            });
        }

        await room.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Room deleted successfully.",
        });

    } catch (error) {
        console.error("DELETE ROOM ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete room.",
        });
    }
};


// Export controller functions
module.exports = {
    createRoom,
    getMyRooms,
    getRoomById,
    updateRoom,
    deleteRoom,
};