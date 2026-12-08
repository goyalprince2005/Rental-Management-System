const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");

require("dotenv").config();

const connectDB = require("../config/db");
const User = require("../models/User");

// Create terminal input interface
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

// Ask questions in terminal
const askQuestion = (question) => {
    return new Promise((resolve) => {
        rl.question(question, resolve);
    });
};

// Main function
const createOwner = async() => {
    try {
        // Connect to MongoDB
        await connectDB();

        console.log("\n--- Create Owner Account ---\n");

        // Collect owner details
        const name = await askQuestion("Enter owner name: ");
        const email = await askQuestion("Enter owner email: ");
        const password = await askQuestion("Enter owner password: ");
        const phone = await askQuestion("Enter phone number (optional): ");

        // Validate required fields
        if (!name.trim() ||
            !email.trim() ||
            !password
        ) {
            throw new Error("Name, email and password are required");
        }

        // Validate password length
        if (password.length < 8) {
            throw new Error("Password must contain at least 8 characters");
        }

        // Normalize email
        const normalizedEmail = email.trim().toLowerCase();

        // Check whether email already exists
        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            throw new Error("This email is already registered");
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create owner account
        const owner = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            passwordHash,
            phone: phone.trim() || undefined,
            role: "owner",
            isVerified: true,
        });

        console.log("\nOwner account created successfully!");
        console.log("Owner ID:", owner._id);
        console.log("Name:", owner.name);
        console.log("Email:", owner.email);
        console.log("Role:", owner.role);

    } catch (error) {
        console.error("\nOwner creation failed:", error.message);

        process.exitCode = 1;

    } finally {
        // Close terminal input
        rl.close();

        // Disconnect from MongoDB
        await mongoose.disconnect();

        console.log("\nDatabase connection closed.");
    }
};

// Execute script
createOwner();