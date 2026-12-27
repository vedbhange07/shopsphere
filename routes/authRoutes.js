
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

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new customer
 *     description: Creates a new customer account.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: John Doe
 *               email:
 *                 type: string
 *                 format: email
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 example: SecurePass123
 *     responses:
 *       201:
 *         description: User registered successfully.
 *       409:
 *         description: Email is already registered.
 *       422:
 *         description: Request validation failed.
 *       500:
 *         description: Server error during registration.
 */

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

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login user
 *     description: Authenticates a user and returns a JWT token.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: SecurePass123
 *     responses:
 *       200:
 *         description: Login successful.
 *       401:
 *         description: Invalid email or password.
 *       403:
 *         description: Account is inactive.
 *       422:
 *         description: Request validation failed.
 *       500:
 *         description: Server error during login.
 */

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

/**
 * @swagger
 * /api/auth/profile:
 *   get:
 *     summary: Get logged-in user profile
 *     description: Returns the profile of the authenticated user.
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile fetched successfully.
 *       401:
 *         description: Authentication required or token invalid.
 *       500:
 *         description: Unable to fetch profile.
 */

// GET /api/auth/profile
router.get("/profile", protect, getProfile);    


module.exports = router;
