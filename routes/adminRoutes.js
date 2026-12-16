
const express = require("express");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    getAdminDashboard
} = require("../controllers/adminController");

const router = express.Router();

// GET /api/admin/dashboard
router.get(
    "/dashboard",
    protect,
    authorizeRoles("admin"),
    getAdminDashboard
);

module.exports = router;
