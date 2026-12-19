
const express = require("express");
const { body } = require("express-validator");

const {
    createPayment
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

module.exports = router;
