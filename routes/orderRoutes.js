
const express = require("express");
const router = express.Router();

const { body, param, query } = require("express-validator");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateRequest = require("../middleware/validateRequest");

const {
    createOrder,
    getMyOrders,
    getOrderById,
    getAllOrders,
    updateOrderStatus,
    cancelOrder
} = require("../controllers/orderController");

const validOrderStatuses = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled"
];

// CREATE ORDER - CUSTOMER
router.post(
    "/",
    protect,
    authorizeRoles("customer"),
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

// CUSTOMER - GET OWN ORDERS
router.get(
    "/my-orders",
    protect,
    authorizeRoles("customer"),
    getMyOrders
);

// ADMIN - GET ALL ORDERS
router.get(
    "/admin/all",
    protect,
    authorizeRoles("admin"),
    [
        query("page").optional().isInt({ min: 1 })
            .withMessage("Page must be a positive integer"),

        query("limit").optional().isInt({ min: 1, max: 50 })
            .withMessage("Limit must be between 1 and 50")
    ],
    validateRequest,
    getAllOrders
);

// ADMIN - UPDATE ORDER STATUS
router.patch(
    "/admin/:id/status",
    protect,
    authorizeRoles("admin"),
    [
        param("id").isMongoId()
            .withMessage("Invalid order ID"),

        body("orderStatus")
            .isIn(validOrderStatuses)
            .withMessage("Invalid order status")
    ],
    validateRequest,
    updateOrderStatus
);
// CUSTOMER - CANCEL OWN ORDER
router.patch(
    "/:id/cancel",
    protect,
    authorizeRoles("customer"),
    [
        param("id").isMongoId()
            .withMessage("Invalid order ID")
    ],
    validateRequest,
    cancelOrder
);
// CUSTOMER - GET SINGLE OWN ORDER
router.get(
    "/:id",
    protect,
    authorizeRoles("customer"),
    [
        param("id").isMongoId()
            .withMessage("Invalid order ID")
    ],
    validateRequest,
    getOrderById
);

module.exports = router;
