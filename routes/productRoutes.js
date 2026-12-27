
const express = require("express");
const { body, param, query } = require("express-validator");
const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateRequest = require("../middleware/validateRequest");
const productCacheMiddleware = require("../middleware/productCacheMiddleware");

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
router.get(
    "/",
    [
        query("search")
            .optional()
            .isString()
            .withMessage("Search must be a string")
            .isLength({ max: 100 })
            .withMessage("Search cannot exceed 100 characters"),

        query("category")
            .optional()
            .isString()
            .withMessage("Category must be a string")
            .isLength({ max: 50 })
            .withMessage("Category cannot exceed 50 characters"),

        query("minPrice")
            .optional()
            .isFloat({ min: 0 })
            .withMessage("Minimum price must be non-negative"),

        query("maxPrice")
            .optional()
            .isFloat({ min: 0 })
            .withMessage("Maximum price must be non-negative"),

        query("page")
            .optional()
            .isInt({ min: 1 })
            .withMessage("Page must be a positive integer"),

        query("limit")
            .optional()
            .isInt({ min: 1, max: 100 })
            .withMessage("Limit must be between 1 and 100"),

        query("sort")
            .optional()
            .isIn([
                "price_asc",
                "price_desc",
                "newest",
                "oldest"
            ])
            .withMessage("Invalid sorting option")
    ],
    validateRequest,
    productCacheMiddleware,
    getProducts
);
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
