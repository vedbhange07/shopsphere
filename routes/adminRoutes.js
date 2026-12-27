
const express = require("express");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    getAdminDashboard
} = require("../controllers/adminController");

const router = express.Router();


/**
 * @swagger
 * /api/admin/dashboard:
 *   get:
 *     summary: Get admin dashboard
 *     description: Returns the authenticated administrator's profile information.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Admin dashboard loaded successfully.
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
 *                   example: Welcome to the ShopSphere Admin Dashboard
 *                 admin:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 *                     email:
 *                       type: string
 *                       format: email
 *                     role:
 *                       type: string
 *                       example: admin
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Admin access required.
 *       500:
 *         description: Unable to load admin dashboard.
 */


// GET /api/admin/dashboard
router.get(
    "/dashboard",
    protect,
    authorizeRoles("admin"),
    getAdminDashboard
);

module.exports = router;
