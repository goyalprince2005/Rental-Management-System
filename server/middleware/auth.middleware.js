const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
    try {
        // Step 1: Check whether JWT_SECRET exists
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is missing from environment variables");

            return res.status(500).json({
                success: false,
                message: "Server authentication configuration error.",
            });
        }

        // Step 2: Get token from request headers
        const authHeader = req.headers.authorization;

        // Step 3: Check whether token exists
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Access denied. No token provided.",
            });
        }

        // Step 4: Extract token
        const token = authHeader.substring(7).trim();

        // Step 5: Validate extracted token
        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Access denied. Invalid token format.",
            });
        }

        // Step 6: Verify JWT token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Step 7: Attach decoded user information to request
        req.user = decoded;

        // Step 8: Move to next middleware or controller
        next();

    } catch (error) {
        // Debugging information for development
        console.error("JWT Verification Error:", error.name);
        console.error("JWT Error Message:", error.message);

        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Token has expired. Please login again.",
            });
        }

        if (error.name === "JsonWebTokenError") {
            return res.status(401).json({
                success: false,
                message: "Invalid token. Please login again.",
            });
        }

        return res.status(401).json({
            success: false,
            message: "Token authentication failed.",
        });
    }
};

module.exports = protect;