const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Email validation
const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

// ============================================
// REGISTER NEW TENANT
// ============================================

const register = async(req, res) => {
    try {
        const { name, email, password, phone } = req.body;

        // Validate required input types
        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid input data",
            });
        }

        // Validate required fields
        if (!name.trim() || !email.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required",
            });
        }

        // Normalize email
        const normalizedEmail = email.trim().toLowerCase();

        // Validate email format
        if (!isValidEmail(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address",
            });
        }

        // Validate password length
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters",
            });
        }

        // Validate optional phone
        if (
            phone !== undefined &&
            phone !== null &&
            typeof phone !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid phone number",
            });
        }

        // Check existing email
        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered",
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create tenant account
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            passwordHash,
            phone: phone ? phone.trim() : undefined,
            role: "tenant",
        });

        return res.status(201).json({
            success: true,
            message: "Tenant registered successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });

    } catch (error) {
        console.error("REGISTRATION ERROR:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email already registered",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Registration failed",
        });
    }
};

// ============================================
// LOGIN EXISTING USER
// ============================================

const login = async(req, res) => {
    try {
        const { email, password } = req.body;

        // Validate input types
        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid input data",
            });
        }

        // Validate required fields
        if (!email.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        // Normalize email
        const normalizedEmail = email.trim().toLowerCase();

        // Validate email
        if (!isValidEmail(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address",
            });
        }

        // Check JWT configuration before login
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is missing");
            return res.status(500).json({
                success: false,
                message: "Server authentication configuration error",
            });
        }

        // Find user
        const user = await User.findOne({
            email: normalizedEmail,
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        // Check stored password hash
        if (
            typeof user.passwordHash !== "string" ||
            !user.passwordHash
        ) {
            console.error("Password hash missing for user:", user._id);

            return res.status(500).json({
                success: false,
                message: "Account authentication data is invalid",
            });
        }

        // Compare entered password with stored hash
        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        // Generate JWT payload
        const payload = {
            id: user._id.toString(),
            role: user.role,
        };

        // Generate JWT token
        const token = jwt.sign(
            payload,
            process.env.JWT_SECRET, {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d",
            }
        );

        // Return successful login response
        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });

    } catch (error) {
        // Detailed server-side debugging
        console.error("LOGIN ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Login failed",
        });
    }
};

// ============================================
// GET CURRENTLY LOGGED-IN USER
// ============================================

const getMe = async(req, res) => {
    try {
        // Find authenticated user
        const user = await User.findById(req.user.id)
            .select("-passwordHash");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "User profile fetched successfully",
            user,
        });

    } catch (error) {
        console.error("GET PROFILE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch user profile",
        });
    }
};

// ============================================
// EXPORT CONTROLLERS
// ============================================

module.exports = {
    register,
    login,
    getMe,
};