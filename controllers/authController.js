
const User = require("../models/User");
const { validationResult } = require("express-validator");

// REGISTER USER
const registerUser = async (req, res) => {
    try {
        // Check validation errors
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const { name, email, password } = req.body;

        // Check whether email already exists
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered"
            });
        }

        // Create new user
        // Password is automatically hashed by the User model
        const user = await User.create({
            name,
            email,
            password
        });

        // Return safe user information
        res.status(201).json({
            success: true,
            message: "User registered successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive,
                createdAt: user.createdAt
            }
        });

    } catch (error) {
        // Handle duplicate email index errors
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered"
            });
        }

        console.error("Registration Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error during registration"
        });
    }
};

module.exports = {
    registerUser
};
