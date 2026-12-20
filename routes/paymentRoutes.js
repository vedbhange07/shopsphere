
const express = require("express");
const { body, param  } = require("express-validator");

const {
    createPayment,
    updatePaymentStatus,
    getMyPayments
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


module.exports = router;
