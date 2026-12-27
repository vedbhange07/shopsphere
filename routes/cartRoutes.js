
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


/**
 * @swagger
 * /api/cart/items:
 *   post:
 *     summary: Add product to cart
 *     description: Adds a product to the authenticated customer's cart. Existing product quantities are increased.
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - productId
 *             properties:
 *               productId:
 *                 type: string
 *                 example: 507f1f77bcf86cd799439011
 *               quantity:
 *                 type: integer
 *                 minimum: 1
 *                 default: 1
 *                 example: 2
 *     responses:
 *       200:
 *         description: Product added to cart successfully.
 *       400:
 *         description: Invalid product ID or quantity, or insufficient stock.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Customer access required.
 *       404:
 *         description: Product not found or inactive.
 *       409:
 *         description: Cart creation conflict.
 *       500:
 *         description: Unable to add product to cart.
 */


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


/**
 * @swagger
 * /api/cart:
 *   get:
 *     summary: Get customer cart
 *     description: Retrieves the authenticated customer's cart with product details, subtotal and availability information.
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart fetched successfully, including an empty cart response when applicable.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Your cart is empty
 *                 count:
 *                   type: integer
 *                   example: 2
 *                 subtotal:
 *                   type: number
 *                   example: 4998
 *                 items:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       product:
 *                         type: object
 *                         nullable: true
 *                         properties:
 *                           _id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           price:
 *                             type: number
 *                           stock:
 *                             type: integer
 *                           isActive:
 *                             type: boolean
 *                       quantity:
 *                         type: integer
 *                       itemSubtotal:
 *                         type: number
 *                       available:
 *                         type: boolean
 *                       availabilityMessage:
 *                         type: string
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Customer access required.
 *       500:
 *         description: Unable to fetch cart.
 */

// GET CART
router.get("/", getCart);


/**
 * @swagger
 * /api/cart/items/{productId}:
 *   patch:
 *     summary: Update cart item quantity
 *     description: Updates the quantity of an existing product in the authenticated customer's cart.
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB product ID.
 *         example: 507f1f77bcf86cd799439011
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - quantity
 *             properties:
 *               quantity:
 *                 type: integer
 *                 minimum: 1
 *                 example: 3
 *     responses:
 *       200:
 *         description: Cart quantity updated successfully.
 *       400:
 *         description: Invalid product ID, quantity or insufficient stock.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Customer access required.
 *       404:
 *         description: Product, cart or cart item not found.
 *       500:
 *         description: Unable to update cart.
 */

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


/**
 * @swagger
 * /api/cart/items/{productId}:
 *   delete:
 *     summary: Remove product from cart
 *     description: Removes a specific product from the authenticated customer's cart.
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB product ID.
 *         example: 507f1f77bcf86cd799439011
 *     responses:
 *       200:
 *         description: Product removed from cart.
 *       400:
 *         description: Invalid product ID.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Customer access required.
 *       404:
 *         description: Cart or product not found in cart.
 *       500:
 *         description: Unable to remove product from cart.
 */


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


/**
 * @swagger
 * /api/cart:
 *   delete:
 *     summary: Clear customer cart
 *     description: Removes all products from the authenticated customer's cart.
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart cleared successfully or cart is already empty.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Customer access required.
 *       500:
 *         description: Unable to clear cart.
 */


// CLEAR CART
router.delete("/", clearCart);

module.exports = router;
