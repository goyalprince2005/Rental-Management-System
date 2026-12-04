const User = require("../models/User");
const bcrypt = require("bcryptjs");

// Register a new user
const register = async(req, res) => {
    try {
        const { name, email, password, phone, role } = req.body;

        // Check required fields
        if (!name || !email || !password || !role) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields",
            });
        }

        // Check whether email already exists
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered",
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create new user
        const user = await User.create({
            name,
            email,
            passwordHash,
            phone,
            role,
        });

        // Send response
        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Registration failed",
        });
    }
};

module.exports = { register };