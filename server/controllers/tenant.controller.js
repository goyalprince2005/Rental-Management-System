const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const User = require("../models/User");
const Tenant = require("../models/Tenant");
const Room = require("../models/Room");
const Property = require("../models/Property");

// Helper: Validate MongoDB ObjectId
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);


// 1. Create Tenant
const createTenant = async(req, res) => {
    let newUser = null;

    try {
        const {
            name,
            email,
            phone,
            room,
            moveInDate,
            moveOutDate,
            securityDeposit,
            rentAmount,
        } = req.body;

        // Step 1: Validate required fields
        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof email !== "string" ||
            !email.trim() ||
            !room ||
            !moveInDate ||
            rentAmount === undefined ||
            rentAmount === null ||
            rentAmount === ""
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, email, room, move-in date and rent amount are required.",
            });
        }

        // Step 2: Normalize and validate email
        const normalizedEmail = email.trim().toLowerCase();

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address.",
            });
        }

        // Step 3: Validate room ID
        if (!isValidId(room)) {
            return res.status(400).json({
                success: false,
                message: "Invalid room ID.",
            });
        }

        // Step 4: Validate dates
        const parsedMoveInDate = new Date(moveInDate);

        if (Number.isNaN(parsedMoveInDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid move-in date.",
            });
        }

        let parsedMoveOutDate;

        if (moveOutDate !== undefined && moveOutDate !== null && moveOutDate !== "") {
            parsedMoveOutDate = new Date(moveOutDate);

            if (
                Number.isNaN(parsedMoveOutDate.getTime()) ||
                parsedMoveOutDate <= parsedMoveInDate
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Move-out date must be after move-in date.",
                });
            }
        }

        // Step 5: Validate rent and security deposit
        const parsedRent = Number(rentAmount);
        const parsedDeposit =
            securityDeposit === undefined || securityDeposit === "" ?
            0 :
            Number(securityDeposit);

        if (!Number.isFinite(parsedRent) || parsedRent < 0) {
            return res.status(400).json({
                success: false,
                message: "Rent amount must be a valid non-negative number.",
            });
        }

        if (!Number.isFinite(parsedDeposit) || parsedDeposit < 0) {
            return res.status(400).json({
                success: false,
                message: "Security deposit must be a valid non-negative number.",
            });
        }

        if (phone !== undefined && typeof phone !== "string") {
            return res.status(400).json({
                success: false,
                message: "Phone number must be a string.",
            });
        }

        // Step 6: Find room and verify property ownership
        const selectedRoom = await Room.findById(room);

        if (!selectedRoom) {
            return res.status(404).json({
                success: false,
                message: "Room not found.",
            });
        }

        const ownedProperty = await Property.findOne({
            _id: selectedRoom.property,
            owner: req.user.id,
        });

        if (!ownedProperty) {
            return res.status(403).json({
                success: false,
                message: "You cannot assign a tenant to this property.",
            });
        }

        // Step 7: Check room availability
        if (selectedRoom.status !== "available") {
            return res.status(409).json({
                success: false,
                message: "This room is not available for tenant assignment.",
            });
        }

        // Step 8: Find or create tenant User account
        let tenantUser = await User.findOne({
            email: normalizedEmail,
        });

        let temporaryPassword = null;

        if (tenantUser) {
            // Never link an owner account as a tenant
            if (tenantUser.role !== "tenant") {
                return res.status(409).json({
                    success: false,
                    message: "This email already belongs to a non-tenant account.",
                });
            }

            // Check whether this user already has an active tenancy
            const existingActiveTenant = await Tenant.findOne({
                user: tenantUser._id,
                status: "active",
            });

            if (existingActiveTenant) {
                return res.status(409).json({
                    success: false,
                    message: "This user already has an active tenancy.",
                });
            }

        } else {
            // Generate a random temporary password
            temporaryPassword = crypto.randomBytes(12).toString("hex");

            const passwordHash = await bcrypt.hash(
                temporaryPassword,
                12
            );

            newUser = await User.create({
                name: name.trim(),
                email: normalizedEmail,
                passwordHash,
                phone: phone ? phone.trim() : undefined,
                role: "tenant",
            });

            tenantUser = newUser;
        }

        // Step 9: Create Tenant record
        const tenantData = {
            user: tenantUser._id,
            room: selectedRoom._id,
            property: selectedRoom.property,
            moveInDate: parsedMoveInDate,
            securityDeposit: parsedDeposit,
            rentAmount: parsedRent,
            status: "active",
        };

        if (parsedMoveOutDate) {
            tenantData.moveOutDate = parsedMoveOutDate;
        }

        const tenant = await Tenant.create(tenantData);

        // Step 10: Update room status
        selectedRoom.status = "occupied";
        await selectedRoom.save();

        // Step 11: Return success response
        const response = {
            success: true,
            message: "Tenant created and room assigned successfully.",
            tenant: {
                id: tenant._id,
                user: tenantUser._id,
                name: tenantUser.name,
                email: tenantUser.email,
                phone: tenantUser.phone,
                room: tenant.room,
                property: tenant.property,
                moveInDate: tenant.moveInDate,
                moveOutDate: tenant.moveOutDate,
                rentAmount: tenant.rentAmount,
                securityDeposit: tenant.securityDeposit,
                status: tenant.status,
            },
        };

        // Only return the generated password for a newly created account.
        // This is a temporary delivery mechanism until email invitations exist.
        if (temporaryPassword) {
            response.temporaryPassword = temporaryPassword;
            response.message =
                "Tenant created successfully. Share the temporary password securely.";
        }

        return res.status(201).json(response);

    } catch (error) {
        // Remove newly created user if tenant creation failed
        if (newUser) {
            await User.deleteOne({ _id: newUser._id }).catch(() => {});
        }

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An active tenant already exists for this room or account.",
            });
        }

        console.error("CREATE TENANT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create tenant.",
        });
    }
};


// Export controller
module.exports = {
    createTenant,
};