
const express = require("express");
const { body } = require("express-validator");

const {
    registerUser,
    loginUser,
    getProfile
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const router = express.Router();
const {
    loginLimiter,
    registerLimiter
} = require("../middleware/rateLimitMiddleware");
const validateRequest = require("../middleware/validateRequest");

// POST /api/auth/register
router.post(
    "/register",
    registerLimiter,
    [
        body("name")
            .trim()
            .notEmpty()
            .withMessage("Name is required")
            .isLength({ min: 2, max: 50 })
            .withMessage("Name must be between 2 and 50 characters"),

        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Please enter a valid email address")
            .normalizeEmail(),

        body("password")
            .notEmpty()
            .withMessage("Password is required")
            .isLength({ min: 8 })
            .withMessage("Password must contain at least 8 characters")
    ],
    validateRequest,
    registerUser
);

// POST /api/auth/login
router.post(
    "/login",
    loginLimiter,
    [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Please enter a valid email address")
            .normalizeEmail(),

        body("password")
            .notEmpty()
            .withMessage("Password is required")
    ],
    validateRequest,
    loginUser
);
// GET /api/auth/profile
router.get("/profile", protect, getProfile);    


module.exports = router;
