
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


/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Create a new order
 *     description: Places an order using the authenticated customer's cart. Product stock is deducted and the cart is cleared after successful order creation.
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - shippingAddress
 *             properties:
 *               shippingAddress:
 *                 type: object
 *                 required:
 *                   - fullName
 *                   - phone
 *                   - addressLine1
 *                   - city
 *                   - state
 *                   - postalCode
 *                   - country
 *                 properties:
 *                   fullName:
 *                     type: string
 *                     example: John Doe
 *                   phone:
 *                     type: string
 *                     example: "9876543210"
 *                   addressLine1:
 *                     type: string
 *                     example: 123 Main Street
 *                   addressLine2:
 *                     type: string
 *                     example: Apartment 4B
 *                   city:
 *                     type: string
 *                     example: Pune
 *                   state:
 *                     type: string
 *                     example: Maharashtra
 *                   postalCode:
 *                     type: string
 *                     example: "411001"
 *                   country:
 *                     type: string
 *                     example: India
 *     responses:
 *       201:
 *         description: Order placed successfully.
 *       400:
 *         description: Invalid shipping address, empty cart, unavailable product or insufficient stock.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Customer access required.
 *       409:
 *         description: Stock conflict or cart update conflict.
 *       500:
 *         description: Unable to create order.
 */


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


/**
 * @swagger
 * /api/orders/my-orders:
 *   get:
 *     summary: Get my orders
 *     description: Retrieves all orders belonging to the authenticated customer, sorted by newest first.
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Customer orders retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 2
 *                 orders:
 *                   type: array
 *                   items:
 *                     type: object
 *                     description: Order document.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Customer access required.
 *       500:
 *         description: Unable to retrieve your orders.
 */


// CUSTOMER - GET OWN ORDERS
router.get(
    "/my-orders",
    protect,
    authorizeRoles("customer"),
    getMyOrders
);


/**
 * @swagger
 * /api/orders/admin/all:
 *   get:
 *     summary: Get all orders (Admin)
 *     description: Retrieves all orders with pagination. Customer name and email are populated. Orders are sorted by newest first.
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Number of orders per page
 *     responses:
 *       200:
 *         description: Orders retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 10
 *                 totalOrders:
 *                   type: integer
 *                   example: 25
 *                 totalPages:
 *                   type: integer
 *                   example: 3
 *                 currentPage:
 *                   type: integer
 *                   example: 1
 *                 orders:
 *                   type: array
 *                   items:
 *                     type: object
 *                     additionalProperties: true
 *       400:
 *         description: Invalid pagination parameters.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Admin access required.
 *       500:
 *         description: Unable to retrieve orders.
 */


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


/**
 * @swagger
 * /api/orders/admin/{id}/status:
 *   patch:
 *     summary: Update order status (Admin)
 *     description: Updates an order status according to the allowed status transition rules.
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB order ID
 *         example: 65f123456789abcdef123456
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - orderStatus
 *             properties:
 *               orderStatus:
 *                 type: string
 *                 enum:
 *                   - pending
 *                   - confirmed
 *                   - processing
 *                   - shipped
 *                   - delivered
 *                   - cancelled
 *                 example: confirmed
 *     responses:
 *       200:
 *         description: Order status updated successfully.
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
 *                   example: Order status updated successfully.
 *                 order:
 *                   type: object
 *                   additionalProperties: true
 *       400:
 *         description: Invalid order ID, invalid status, or invalid status transition.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Admin access required.
 *       404:
 *         description: Order not found.
 *       500:
 *         description: Unable to update order status.
 */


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


/**
 * @swagger
 * /api/orders/{id}/cancel:
 *   patch:
 *     summary: Cancel my order
 *     description: Cancels an authenticated customer's own order if its status is pending or confirmed. Product stock is restored within a MongoDB transaction.
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB order ID
 *         example: 65f123456789abcdef123456
 *     responses:
 *       200:
 *         description: Order cancelled and product stock restored successfully.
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
 *                   example: Order cancelled and product stock restored successfully.
 *                 order:
 *                   type: object
 *                   additionalProperties: true
 *       400:
 *         description: Order cannot be cancelled in its current status.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Customer access required.
 *       404:
 *         description: Order not found or does not belong to the customer.
 *       409:
 *         description: Product associated with the order was not found.
 *       500:
 *         description: Unable to cancel order.
 */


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


/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     summary: Get order by ID
 *     description: Retrieves a single order belonging to the authenticated customer.
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB order ID
 *         example: 65f123456789abcdef123456
 *     responses:
 *       200:
 *         description: Order retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 order:
 *                   type: object
 *                   description: Retrieved order document.
 *       400:
 *         description: Invalid MongoDB order ID.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Customer access required.
 *       404:
 *         description: Order not found.
 *       500:
 *         description: Unable to retrieve order.
 */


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
