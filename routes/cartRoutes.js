
const express = require("express");
const router = express.Router();

const { body, param } = require("express-validator");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateRequest = require("../middleware/validateRequest");

const {
    addToCart,
    getCart,
    updateCartItem,
    removeCartItem,
    clearCart
} = require("../controllers/cartController");

// Authentication and authorization
router.use(protect, authorizeRoles("customer"));

// ADD PRODUCT
router.post(
    "/items",
    [
        body("productId")
            .isMongoId()
            .withMessage("A valid product ID is required"),

        body("quantity")
            .optional()
            .isInt({ min: 1 })
            .withMessage("Quantity must be a positive integer")
            .toInt()
    ],
    validateRequest,
    addToCart
);

// GET CART
router.get("/", getCart);

// UPDATE QUANTITY
router.patch(
    "/items/:productId",
    [
        param("productId")
            .isMongoId()
            .withMessage("Invalid product ID"),

        body("quantity")
            .exists()
            .withMessage("Quantity is required")
            .bail()
            .isInt({ min: 1 })
            .withMessage("Quantity must be a positive integer")
            .toInt()
    ],
    validateRequest,
    updateCartItem
);

// REMOVE PRODUCT
router.delete(
    "/items/:productId",
    [
        param("productId")
            .isMongoId()
            .withMessage("Invalid product ID")
    ],
    validateRequest,
    removeCartItem
);

// CLEAR CART
router.delete("/", clearCart);

module.exports = router;
