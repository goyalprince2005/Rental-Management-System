const mongoose = require("mongoose");

const Payment = require("../models/Payment");
const Tenant = require("../models/Tenant");
const Property = require("../models/Property");

// ==================================================
// HELPER FUNCTIONS
// ==================================================

// Validate MongoDB ObjectId
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Populate payment information
const populatePayment = (query) => {
    return query
        .populate({
            path: "tenant",
            populate: {
                path: "user",
                select: "name email phone",
            },
        })
        .populate("property", "propertyName address")
        .populate("room", "roomNumber roomType rent");
};

// Get properties owned by logged-in owner
const getOwnerPropertyIds = async(ownerId) => {
    const properties = await Property.find({
        owner: ownerId,
    }).select("_id");

    return properties.map((property) => property._id);
};

// Validate payment month
const isValidPaymentMonth = (month) => {
    return (
        typeof month === "string" &&
        /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    );
};


// ==================================================
// 1. CREATE PAYMENT
// ==================================================

const createPayment = async(req, res) => {
    try {
        const {
            tenant,
            amount,
            paymentDate,
            paymentForMonth,
            paymentMethod,
            status,
            transactionId,
        } = req.body;

        // Step 1: Validate required fields
        if (!tenant ||
            amount === undefined ||
            amount === null ||
            amount === "" ||
            !paymentForMonth
        ) {
            return res.status(400).json({
                success: false,
                message: "Tenant, amount and payment month are required.",
            });
        }

        // Step 2: Validate tenant ID
        if (!isValidId(tenant)) {
            return res.status(400).json({
                success: false,
                message: "Invalid tenant ID.",
            });
        }

        // Step 3: Validate payment amount
        const parsedAmount = Number(amount);

        if (!Number.isFinite(parsedAmount) ||
            parsedAmount <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment amount must be greater than zero.",
            });
        }

        // Step 4: Validate payment month
        if (!isValidPaymentMonth(paymentForMonth)) {
            return res.status(400).json({
                success: false,
                message: "Payment month must be in YYYY-MM format.",
            });
        }

        // Step 5: Validate optional payment date
        let parsedPaymentDate;

        if (paymentDate !== undefined) {
            parsedPaymentDate = new Date(paymentDate);

            if (Number.isNaN(parsedPaymentDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment date.",
                });
            }
        }

        // Step 6: Validate optional string fields
        if (
            paymentMethod !== undefined &&
            typeof paymentMethod !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment method must be a string.",
            });
        }

        if (
            status !== undefined &&
            typeof status !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment status must be a string.",
            });
        }

        if (
            transactionId !== undefined &&
            typeof transactionId !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Transaction ID must be a string.",
            });
        }

        // Step 7: Verify tenant belongs to logged-in owner
        const propertyIds = await getOwnerPropertyIds(req.user.id);

        const selectedTenant = await Tenant.findOne({
            _id: tenant,
            property: { $in: propertyIds },
        });

        if (!selectedTenant) {
            return res.status(404).json({
                success: false,
                message: "Tenant not found in your properties.",
            });
        }

        // Step 8: Prevent duplicate monthly payment
        const existingPayment = await Payment.findOne({
            tenant: selectedTenant._id,
            paymentForMonth,
        });

        if (existingPayment) {
            return res.status(409).json({
                success: false,
                message: "A payment record already exists for this tenant and month.",
            });
        }

        // Step 9: Create payment
        const payment = await Payment.create({
            tenant: selectedTenant._id,
            property: selectedTenant.property,
            room: selectedTenant.room,
            amount: parsedAmount,
            paymentDate: parsedPaymentDate,
            paymentForMonth,
            paymentMethod: paymentMethod || "upi",
            status: status || "pending",
            transactionId: transactionId ?
                transactionId.trim() :
                undefined,
        });

        // Step 10: Return response
        const populatedPayment = await populatePayment(
            Payment.findById(payment._id)
        );

        return res.status(201).json({
            success: true,
            message: "Payment record created successfully.",
            payment: populatedPayment,
        });

    } catch (error) {
        console.error("CREATE PAYMENT ERROR:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A payment record already exists for this tenant and month.",
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to create payment.",
        });
    }
};


// ==================================================
// 2. GET ALL PAYMENTS OF LOGGED-IN OWNER
// ==================================================

const getMyPayments = async(req, res) => {
    try {
        const propertyIds = await getOwnerPropertyIds(req.user.id);

        const payments = await populatePayment(
            Payment.find({
                property: { $in: propertyIds },
            })
        ).sort({ paymentDate: -1 });

        return res.status(200).json({
            success: true,
            count: payments.length,
            payments,
        });

    } catch (error) {
        console.error("GET PAYMENTS ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch payments.",
        });
    }
};


// ==================================================
// 3. GET PAYMENT BY ID
// ==================================================

const getPaymentById = async(req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment ID.",
            });
        }

        const propertyIds = await getOwnerPropertyIds(req.user.id);

        const payment = await populatePayment(
            Payment.findOne({
                _id: id,
                property: { $in: propertyIds },
            })
        );

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found.",
            });
        }

        return res.status(200).json({
            success: true,
            payment,
        });

    } catch (error) {
        console.error("GET PAYMENT ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch payment details.",
        });
    }
};


// ==================================================
// 4. UPDATE PAYMENT
// ==================================================

const updatePayment = async(req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment ID.",
            });
        }

        const propertyIds = await getOwnerPropertyIds(req.user.id);

        const payment = await Payment.findOne({
            _id: id,
            property: { $in: propertyIds },
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found.",
            });
        }

        const {
            amount,
            paymentDate,
            paymentForMonth,
            paymentMethod,
            status,
            transactionId,
        } = req.body;

        // Update amount
        if (amount !== undefined) {
            const parsedAmount = Number(amount);

            if (!Number.isFinite(parsedAmount) ||
                parsedAmount <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Payment amount must be greater than zero.",
                });
            }

            payment.amount = parsedAmount;
        }

        // Update payment date
        if (paymentDate !== undefined) {
            const parsedDate = new Date(paymentDate);

            if (Number.isNaN(parsedDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment date.",
                });
            }

            payment.paymentDate = parsedDate;
        }

        // Update payment month
        if (paymentForMonth !== undefined) {
            if (!isValidPaymentMonth(paymentForMonth)) {
                return res.status(400).json({
                    success: false,
                    message: "Payment month must be in YYYY-MM format.",
                });
            }

            payment.paymentForMonth = paymentForMonth;
        }

        // Update payment method
        if (paymentMethod !== undefined) {
            if (typeof paymentMethod !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Payment method must be a string.",
                });
            }

            payment.paymentMethod = paymentMethod;
        }

        // Update payment status
        if (status !== undefined) {
            if (typeof status !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Payment status must be a string.",
                });
            }

            payment.status = status;
        }

        // Update transaction ID
        if (transactionId !== undefined) {
            if (typeof transactionId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Transaction ID must be a string.",
                });
            }

            payment.transactionId = transactionId.trim();
        }

        await payment.save();

        const updatedPayment = await populatePayment(
            Payment.findById(payment._id)
        );

        return res.status(200).json({
            success: true,
            message: "Payment updated successfully.",
            payment: updatedPayment,
        });

    } catch (error) {
        console.error("UPDATE PAYMENT ERROR:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A payment record already exists for this tenant and month.",
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update payment.",
        });
    }
};


// ==================================================
// 5. DELETE PAYMENT
// ==================================================

const deletePayment = async(req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment ID.",
            });
        }

        const propertyIds = await getOwnerPropertyIds(req.user.id);

        const payment = await Payment.findOne({
            _id: id,
            property: { $in: propertyIds },
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found.",
            });
        }

        // Protect paid payment history
        if (payment.status === "paid") {
            return res.status(409).json({
                success: false,
                message: "Paid payment records cannot be deleted.",
            });
        }

        await Payment.deleteOne({
            _id: payment._id,
        });

        return res.status(200).json({
            success: true,
            message: "Payment record deleted successfully.",
            paymentId: payment._id,
        });

    } catch (error) {
        console.error("DELETE PAYMENT ERROR:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to delete payment.",
        });
    }
};


// ==================================================
// EXPORT ALL PAYMENT CONTROLLERS
// ==================================================

module.exports = {
    createPayment,
    getMyPayments,
    getPaymentById,
    updatePayment,
    deletePayment,
};