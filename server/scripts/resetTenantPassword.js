require("dotenv").config();

const bcrypt = require("bcrypt");
const connectDB = require("../config/db");
const User = require("../models/User");

const resetTenantPassword = async() => {
    try {
        await connectDB();

        const email = "rahul.test@example.com";
        const newPassword = "ChooseYourNewPassword123";

        const user = await User.findOne({
            email: email.toLowerCase().trim(),
            role: "tenant",
        });

        if (!user) {
            console.log("ERROR: Tenant account not found.");
            process.exit(1);
        }

        console.log("Tenant account found:", user.email);
        console.log("Role:", user.role);

        const passwordHash = await bcrypt.hash(newPassword, 12);

        user.passwordHash = passwordHash;
        await user.save();

        // Verify the newly saved password
        const updatedUser = await User.findById(user._id);

        const isPasswordCorrect = await bcrypt.compare(
            newPassword,
            updatedUser.passwordHash
        );

        console.log("Password saved:", Boolean(updatedUser.passwordHash));
        console.log("Password verification:", isPasswordCorrect);

        if (!isPasswordCorrect) {
            throw new Error("Password verification failed.");
        }

        console.log("SUCCESS: Tenant password reset and verified.");

        process.exit(0);

    } catch (error) {
        console.error("Password reset failed:", error.message);
        process.exit(1);
    }
};

resetTenantPassword();