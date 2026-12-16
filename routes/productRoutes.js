
const express = require("express");
const { body, param } = require("express-validator");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    createProduct,
    getProducts,
    getProductById,
    updateProduct,
    deleteProduct
} = require("../controllers/productController");

const router = express.Router();

// CREATE PRODUCT - ADMIN
router.post(
    "/",
    protect,
    authorizeRoles("admin"),
    [
        body("name")
            .trim()
            .notEmpty()
            .withMessage("Product name is required")
            .isLength({ min: 2, max: 100 }),

        body("description")
            .trim()
            .notEmpty()
            .withMessage("Description is required")
            .isLength({ max: 1000 }),

        body("price")
            .isFloat({ min: 0 })
            .withMessage("Price must be a non-negative number")
            .toFloat(),

        body("category")
            .trim()
            .notEmpty()
            .withMessage("Category is required"),

        body("stock")
            .optional()
            .isInt({ min: 0 })
            .withMessage("Stock must be a non-negative integer")
            .toInt(),

        body("image")
            .optional()
            .isString()
            .withMessage("Image must be a string")
    ],
    createProduct
);

// GET ALL PRODUCTS - PUBLIC
router.get("/", getProducts);

// GET SINGLE PRODUCT - PUBLIC
router.get(
    "/:id",
    [
        param("id").isMongoId().withMessage("Invalid product ID")
    ],
    getProductById
);

// UPDATE PRODUCT - ADMIN
router.put(
    "/:id",
    protect,
    authorizeRoles("admin"),
    [
        param("id").isMongoId().withMessage("Invalid product ID"),

        body("name")
            .optional()
            .trim()
            .isLength({ min: 2, max: 100 }),

        body("description")
            .optional()
            .trim()
            .notEmpty()
            .isLength({ max: 1000 }),

        body("price")
            .optional()
            .isFloat({ min: 0 })
            .withMessage("Price must be non-negative")
            .toFloat(),

        body("category")
            .optional()
            .trim()
            .notEmpty(),

        body("stock")
            .optional()
            .isInt({ min: 0 })
            .withMessage("Stock must be non-negative")
            .toInt(),

        body("image")
            .optional()
            .isString(),

        body("isActive")
            .optional()
            .isBoolean()
            .withMessage("isActive must be true or false")
            .toBoolean()
    ],
    updateProduct
);

// DELETE PRODUCT - ADMIN
router.delete(
    "/:id",
    protect,
    authorizeRoles("admin"),
    [
        param("id").isMongoId().withMessage("Invalid product ID")
    ],
    deleteProduct
);

module.exports = router;
