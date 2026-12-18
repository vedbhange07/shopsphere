
const express = require("express");
const router = express.Router();

const { body } = require("express-validator");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateRequest = require("../middleware/validateRequest");

const { createOrder } = require("../controllers/orderController");

// All order routes require customer authentication
router.use(protect, authorizeRoles("customer"));

// CREATE ORDER
router.post(
    "/",
    [
        body("shippingAddress").isObject()
            .withMessage("Shipping address is required"),

        body("shippingAddress.fullName")
            .trim()
            .notEmpty()
            .withMessage("Full name is required"),

        body("shippingAddress.phone")
            .trim()
            .notEmpty()
            .withMessage("Phone number is required"),

        body("shippingAddress.addressLine1")
            .trim()
            .notEmpty()
            .withMessage("Address line 1 is required"),

        body("shippingAddress.addressLine2")
            .optional()
            .trim(),

        body("shippingAddress.city")
            .trim()
            .notEmpty()
            .withMessage("City is required"),

        body("shippingAddress.state")
            .trim()
            .notEmpty()
            .withMessage("State is required"),

        body("shippingAddress.postalCode")
            .trim()
            .notEmpty()
            .withMessage("Postal code is required"),

        body("shippingAddress.country")
            .trim()
            .notEmpty()
            .withMessage("Country is required")
    ],
    validateRequest,
    createOrder
);

module.exports = router;
