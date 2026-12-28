const express = require("express");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    getMonitoringMetrics
} = require("../controllers/monitoringController");

const router = express.Router();

/**
 * @swagger
 * /api/monitoring/metrics:
 *   get:
 *     summary: Get API performance metrics
 *     description: Retrieves API request counts, response times, and endpoint statistics. Admin access required.
 *     tags: [Monitoring]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: API monitoring metrics retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin access required
 *       500:
 *         description: Unable to retrieve monitoring metrics
 */

// GET API monitoring metrics - ADMIN ONLY
router.get(
    "/metrics",
    protect,
    authorizeRoles("admin"),
    getMonitoringMetrics
);

module.exports = router;