
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const User = require("../models/User");
const Tenant = require("../models/Tenant");
const Room = require("../models/Room");
const Property = require("../models/Property");

// ==================================================
// HELPER FUNCTIONS
// ==================================================

// Validate MongoDB ObjectId
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Create error with HTTP status
const createError = (status, message) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

// Populate tenant information
const populateTenant = (query) => {
    return query
        .populate("user", "name email phone")
        .populate("room", "roomNumber roomType rent status")
        .populate("property", "propertyName address");
};

// Get properties owned by logged-in owner
const getOwnerPropertyIds = async (ownerId) => {
    const properties = await Property.find({
        owner: ownerId,
    }).select("_id");

    return properties.map((property) => property._id);
};


// ==================================================
// 1. CREATE TENANT
// ==================================================

const createTenant = async (req, res) => {
    let temporaryPassword = null;
    let createdTenant = null;

    const session = await mongoose.startSession();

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

        if (
            moveOutDate !== undefined &&
            moveOutDate !== null &&
            moveOutDate !== ""
        ) {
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
            securityDeposit === undefined || securityDeposit === ""
                ? 0
                : Number(securityDeposit);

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

        // Step 6: Start database transaction
        await session.withTransaction(async () => {

            // Find selected room
            const selectedRoom = await Room.findById(room).session(session);

            if (!selectedRoom) {
                throw createError(404, "Room not found.");
            }

            // Verify property ownership
            const ownedProperty = await Property.findOne({
                _id: selectedRoom.property,
                owner: req.user.id,
            }).session(session);

            if (!ownedProperty) {
                throw createError(
                    403,
                    "You cannot assign a tenant to this property."
                );
            }

            // Check room availability
            if (selectedRoom.status !== "available") {
                throw createError(
                    409,
                    "This room is not available for tenant assignment."
                );
            }

            // Step 7: Find or create tenant account
            let tenantUser = await User.findOne({
                email: normalizedEmail,
            }).session(session);

            if (tenantUser) {
                if (tenantUser.role !== "tenant") {
                    throw createError(
                        409,
                        "This email already belongs to a non-tenant account."
                    );
                }

                const existingActiveTenant = await Tenant.findOne({
                    user: tenantUser._id,
                    status: "active",
                }).session(session);

                if (existingActiveTenant) {
                    throw createError(
                        409,
                        "This user already has an active tenancy."
                    );
                }
            } else {
                // Generate temporary password
                temporaryPassword = crypto.randomBytes(12).toString("hex");

                const passwordHash = await bcrypt.hash(
                    temporaryPassword,
                    12
                );

                const users = await User.create(
                    [{
                        name: name.trim(),
                        email: normalizedEmail,
                        passwordHash,
                        phone: phone ? phone.trim() : undefined,
                        role: "tenant",
                    }],
                    { session }
                );

                tenantUser = users[0];
            }

            // Step 8: Create tenant record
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

            const tenants = await Tenant.create(
                [tenantData],
                { session }
            );

            createdTenant = tenants[0];

            // Step 9: Update room status
            selectedRoom.status = "occupied";
            await selectedRoom.save({ session });
        });

        // Step 10: Return success response
        const tenantUser = await User.findById(createdTenant.user)
            .select("name email phone");

        const response = {
            success: true,
            message: "Tenant created and room assigned successfully.",
            tenant: {
                id: createdTenant._id,
                user: tenantUser._id,
                name: tenantUser.name,
                email: tenantUser.email,
                phone: tenantUser.phone,
                room: createdTenant.room,
                property: createdTenant.property,
                moveInDate: createdTenant.moveInDate,
                moveOutDate: createdTenant.moveOutDate,
                rentAmount: createdTenant.rentAmount,
                securityDeposit: createdTenant.securityDeposit,
                status: createdTenant.status,
            },
        };

        if (temporaryPassword) {
            response.temporaryPassword = temporaryPassword;
            response.message =
                "Tenant created successfully. Share the temporary password securely.";
        }

        return res.status(201).json(response);

    } catch (error) {
        console.error("CREATE TENANT ERROR:", error.message);

        if (error.status) {
            return res.status(error.status).json({
                success: false,
                message: error.message,
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An active tenant already exists for this room or account.",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to create tenant.",
        });

    } finally {
        await session.endSession();
    }
};


// ==================================================
// 2. GET ALL TENANTS
// ==================================================

const getMyTenants = async (req, res) => {
    try {
        const propertyIds = await getOwnerPropertyIds(req.user.id);

        const tenants = await populateTenant(
            Tenant.find({
                property: { $in: propertyIds },
            })
        ).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: tenants.length,
            tenants,
        });

    } catch (error) {
        console.error("GET TENANTS ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch tenants.",
        });
    }
};


// ==================================================
// 3. GET TENANT BY ID
// ==================================================

const getTenantById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid tenant ID.",
            });
        }

        const propertyIds = await getOwnerPropertyIds(req.user.id);

        const tenant = await populateTenant(
            Tenant.findOne({
                _id: id,
                property: { $in: propertyIds },
            })
        );

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: "Tenant not found.",
            });
        }

        return res.status(200).json({
            success: true,
            tenant,
        });

    } catch (error) {
        console.error("GET TENANT ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch tenant details.",
        });
    }
};


// ==================================================
// 4. UPDATE TENANT
// ==================================================

const updateTenant = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid tenant ID.",
            });
        }

        const propertyIds = await getOwnerPropertyIds(req.user.id);

        const tenant = await Tenant.findOne({
            _id: id,
            property: { $in: propertyIds },
        });

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: "Tenant not found.",
            });
        }

        if (tenant.status !== "active") {
            return res.status(400).json({
                success: false,
                message: "Inactive tenant details cannot be updated.",
            });
        }

        const {
            name,
            email,
            phone,
            moveInDate,
            moveOutDate,
            securityDeposit,
            rentAmount,
        } = req.body;

        // Find tenant user account
        const tenantUser = await User.findById(tenant.user);

        if (!tenantUser || tenantUser.role !== "tenant") {
            return res.status(404).json({
                success: false,
                message: "Tenant user account not found.",
            });
        }

        // Update name
        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Name must be a valid non-empty string.",
                });
            }

            tenantUser.name = name.trim();
        }

        // Update email
        if (email !== undefined) {
            if (typeof email !== "string" || !email.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Email must be a valid string.",
                });
            }

            const normalizedEmail = email.trim().toLowerCase();
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailRegex.test(normalizedEmail)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid email address.",
                });
            }

            const existingUser = await User.findOne({
                email: normalizedEmail,
                _id: { $ne: tenantUser._id },
            });

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "This email is already registered.",
                });
            }

            tenantUser.email = normalizedEmail;
        }

        // Update phone
        if (phone !== undefined) {
            if (typeof phone !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Phone number must be a string.",
                });
            }

            tenantUser.phone = phone.trim();
        }

        // Update move-in date
        let updatedMoveInDate = tenant.moveInDate;

        if (moveInDate !== undefined) {
            updatedMoveInDate = new Date(moveInDate);

            if (Number.isNaN(updatedMoveInDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid move-in date.",
                });
            }

            tenant.moveInDate = updatedMoveInDate;
        }

        // Update move-out date
        if (moveOutDate !== undefined) {
            if (moveOutDate === null || moveOutDate === "") {
                tenant.moveOutDate = undefined;
            } else {
                const parsedDate = new Date(moveOutDate);

                if (
                    Number.isNaN(parsedDate.getTime()) ||
                    parsedDate <= updatedMoveInDate
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Move-out date must be after move-in date.",
                    });
                }

                tenant.moveOutDate = parsedDate;
            }
        } else if (
            tenant.moveOutDate &&
            tenant.moveOutDate <= updatedMoveInDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Move-out date must be after move-in date.",
            });
        }

        // Update rent amount
        if (rentAmount !== undefined) {
            const parsedRent = Number(rentAmount);

            if (!Number.isFinite(parsedRent) || parsedRent < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Rent amount must be a valid non-negative number.",
                });
            }

            tenant.rentAmount = parsedRent;
        }

        // Update security deposit
        if (securityDeposit !== undefined) {
            const parsedDeposit = Number(securityDeposit);

            if (!Number.isFinite(parsedDeposit) || parsedDeposit < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Security deposit must be a valid non-negative number.",
                });
            }

            tenant.securityDeposit = parsedDeposit;
        }

        await tenantUser.save();
        await tenant.save();

        const updatedTenant = await populateTenant(
            Tenant.findById(tenant._id)
        );

        return res.status(200).json({
            success: true,
            message: "Tenant updated successfully.",
            tenant: updatedTenant,
        });

    } catch (error) {
        console.error("UPDATE TENANT ERROR:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered.",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update tenant.",
        });
    }
};


// ==================================================
// 5. DELETE TENANT / MOVE OUT
// ==================================================

const deleteTenant = async (req, res) => {
    try {
        const { id } = req.params;

        // Step 1: Validate tenant ID
        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid tenant ID.",
            });
        }

        // Step 2: Verify owner property access
        const propertyIds = await getOwnerPropertyIds(req.user.id);

        const tenant = await Tenant.findOne({
            _id: id,
            property: { $in: propertyIds },
        });

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: "Tenant not found.",
            });
        }

        // Step 3: Check tenant status
        if (tenant.status === "inactive") {
            return res.status(409).json({
                success: false,
                message: "Tenant is already inactive.",
            });
        }

        // Step 4: Deactivate tenant
        tenant.status = "inactive";

        // IMPORTANT:
        // Move-out date must be later than move-in date.
        // If move-in is in the future, do not set move-out date.
        if (!tenant.moveOutDate) {
            const currentDate = new Date();

            if (currentDate > tenant.moveInDate) {
                tenant.moveOutDate = currentDate;
            }
        }

        await tenant.save();

        // Step 5: Update room status
        const room = await Room.findById(tenant.room);

        if (room && room.status === "occupied") {
            const anotherActiveTenant = await Tenant.exists({
                room: tenant.room,
                status: "active",
            });

            if (!anotherActiveTenant) {
                room.status = "available";
                await room.save();
            }
        }

        // Step 6: Return success response
        return res.status(200).json({
            success: true,
            message: "Tenant moved out and deactivated successfully.",
            tenantId: tenant._id,
            status: tenant.status,
        });

    } catch (error) {
        console.error("DELETE TENANT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to deactivate tenant.",
        });
    }
};


// ==================================================
// EXPORT ALL TENANT CONTROLLERS
// ==================================================

module.exports = {
    createTenant,
    getMyTenants,
    getTenantById,
    updateTenant,
    deleteTenant,
};
