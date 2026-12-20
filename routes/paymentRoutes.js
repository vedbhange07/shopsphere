
const express = require("express");
const { body, param, query } = require("express-validator");
const {
    createPayment,
    updatePaymentStatus,
    getMyPayments,
    getPaymentById,
    getAllPayments
} = require("../controllers/paymentController");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateRequest = require("../middleware/validateRequest");

const router = express.Router();

// CREATE PAYMENT
router.post(
    "/",
    protect,
    authorizeRoles("customer"),
    [
        body("orderId")
            .isMongoId()
            .withMessage("Please provide a valid order ID."),

        body("paymentMethod")
            .isIn(["cod", "card", "upi", "netbanking"])
            .withMessage("Invalid payment method.")
    ],
    validateRequest,
    createPayment
);

// UPDATE PAYMENT STATUS (ADMIN)
router.patch(
    "/admin/:id/status",
    protect,
    authorizeRoles("admin"),
    [
        param("id")
            .isMongoId()
            .withMessage("Please provide a valid payment ID."),

        body("paymentStatus")
            .isIn(["paid", "failed", "refunded"])
            .withMessage("Invalid payment status.")
    ],
    validateRequest,
    updatePaymentStatus
);
// GET CUSTOMER PAYMENT HISTORY
router.get(
    "/my-payments",
    protect,
    authorizeRoles("customer"),
    getMyPayments
);
// GET INDIVIDUAL PAYMENT
router.get(
    "/:id",
    protect,
    authorizeRoles("customer"),
    [
        param("id")
            .isMongoId()
            .withMessage("Please provide a valid payment ID.")
    ],
    validateRequest,
    getPaymentById
);


// GET ALL PAYMENTS (ADMIN)
router.get(
    "/admin/all",
    protect,
    authorizeRoles("admin"),
    [
        query("page")
            .optional()
            .isInt({ min: 1 })
            .withMessage("Page must be a positive integer."),

        query("limit")
            .optional()
            .isInt({ min: 1, max: 100 })
            .withMessage("Limit must be between 1 and 100."),

        query("paymentStatus")
            .optional()
            .isIn(["pending", "paid", "failed", "refunded"])
            .withMessage("Invalid payment status filter.")
    ],
    validateRequest,
    getAllPayments
);




module.exports = router;
