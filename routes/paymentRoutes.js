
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


/**
 * @swagger
 * /api/payments:
 *   post:
 *     summary: Create a payment
 *     description: Creates a payment record for an order belonging to the authenticated customer. The amount is taken from the order and payment status is initially pending.
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - orderId
 *               - paymentMethod
 *             properties:
 *               orderId:
 *                 type: string
 *                 example: 65f123456789abcdef123456
 *               paymentMethod:
 *                 type: string
 *                 enum:
 *                   - cod
 *                   - card
 *                   - upi
 *                   - netbanking
 *                 example: upi
 *     responses:
 *       201:
 *         description: Payment created successfully.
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
 *                   example: Payment created successfully.
 *                 payment:
 *                   type: object
 *                   additionalProperties: true
 *       400:
 *         description: Payment already exists for this order.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Customer access required.
 *       404:
 *         description: Order not found or does not belong to the customer.
 *       500:
 *         description: Unable to create payment.
 */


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

/**
 * @swagger
 * /api/payments/admin/{id}/status:
 *   patch:
 *     summary: Update payment status
 *     description: Allows an admin to update a payment status. Allowed transitions are pending to paid or failed, and paid to refunded. Failed and refunded payments are terminal.
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB payment ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - paymentStatus
 *             properties:
 *               paymentStatus:
 *                 type: string
 *                 enum:
 *                   - paid
 *                   - failed
 *                   - refunded
 *                 example: paid
 *     responses:
 *       200:
 *         description: Payment status updated successfully.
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
 *                   example: Payment status updated successfully.
 *                 payment:
 *                   type: object
 *                   additionalProperties: true
 *       400:
 *         description: Invalid payment ID, status value, or status transition.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Admin access required.
 *       404:
 *         description: Payment or related order not found.
 *       500:
 *         description: Unable to update payment status.
 */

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

/**
 * @swagger
 * /api/payments/my-payments:
 *   get:
 *     summary: Get customer payment history
 *     description: Retrieves all payments belonging to the authenticated customer, including related order details, sorted by newest first.
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Payment history retrieved successfully.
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
 *                 payments:
 *                   type: array
 *                   items:
 *                     type: object
 *                     additionalProperties: true
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Customer access required.
 *       500:
 *         description: Unable to retrieve payment history.
 */

// GET CUSTOMER PAYMENT HISTORY
router.get(
    "/my-payments",
    protect,
    authorizeRoles("customer"),
    getMyPayments
);

/**
 * @swagger
 * /api/payments/{id}:
 *   get:
 *     summary: Get payment by ID
 *     description: Retrieves an individual payment belonging to the authenticated customer, including related order details.
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB payment ID
 *     responses:
 *       200:
 *         description: Payment details retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 payment:
 *                   type: object
 *                   additionalProperties: true
 *       400:
 *         description: Invalid payment ID.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Customer access required.
 *       404:
 *         description: Payment not found or does not belong to the customer.
 *       500:
 *         description: Unable to retrieve payment details.
 */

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

/**
 * @swagger
 * /api/payments/admin/all:
 *   get:
 *     summary: Get all payments
 *     description: Retrieves all payments with pagination and an optional payment status filter. Includes customer and related order details.
 *     tags: [Payments]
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
 *           maximum: 100
 *           default: 10
 *         description: Number of payments per page
 *       - in: query
 *         name: paymentStatus
 *         schema:
 *           type: string
 *           enum:
 *             - pending
 *             - paid
 *             - failed
 *             - refunded
 *         description: Filter payments by status
 *     responses:
 *       200:
 *         description: Payments retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 totalPayments:
 *                   type: integer
 *                   example: 25
 *                 currentPage:
 *                   type: integer
 *                   example: 1
 *                 totalPages:
 *                   type: integer
 *                   example: 3
 *                 payments:
 *                   type: array
 *                   items:
 *                     type: object
 *                     additionalProperties: true
 *       400:
 *         description: Invalid pagination values or payment status filter.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Admin access required.
 *       500:
 *         description: Unable to retrieve payments.
 */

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
