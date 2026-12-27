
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

/**
 * @swagger
 * /api/products:
 *   post:
 *     summary: Create a new product
 *     description: Creates a product. Admin authentication is required.
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - description
 *               - price
 *               - category
 *             properties:
 *               name:
 *                 type: string
 *                 example: Wireless Headphones
 *               description:
 *                 type: string
 *                 example: Noise cancelling wireless headphones.
 *               price:
 *                 type: number
 *                 minimum: 0
 *                 example: 2499
 *               category:
 *                 type: string
 *                 example: Electronics
 *               stock:
 *                 type: integer
 *                 minimum: 0
 *                 example: 50
 *               image:
 *                 type: string
 *                 example: https://example.com/headphones.jpg
 *     responses:
 *       201:
 *         description: Product created successfully.
 *       400:
 *         description: Invalid product data.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Admin access required.
 *       500:
 *         description: Unable to create product.
 */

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

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Get all active products
 *     description: Returns active products with search, filtering, sorting and pagination.
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search products by name.
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter products by category.
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *           minimum: 0
 *         description: Minimum product price.
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *           minimum: 0
 *         description: Maximum product price.
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number.
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of products per page.
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [price_asc, price_desc, newest, oldest]
 *         description: Product sorting option.
 *     responses:
 *       200:
 *         description: Products fetched successfully.
 *       400:
 *         description: Invalid price range or pagination.
 *       500:
 *         description: Unable to fetch products.
 */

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

/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     summary: Get product by ID
 *     description: Returns details of a single active product.
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB product ID.
 *         example: 507f1f77bcf86cd799439011
 *     responses:
 *       200:
 *         description: Product fetched successfully.
 *       400:
 *         description: Invalid product ID.
 *       404:
 *         description: Product not found.
 *       500:
 *         description: Unable to fetch product.
 */

// GET SINGLE PRODUCT - PUBLIC
router.get(
    "/:id",
    [
        param("id").isMongoId().withMessage("Invalid product ID")
    ],
    validateRequest,
    getProductById
);

/**
 * @swagger
 * /api/products/{id}:
 *   put:
 *     summary: Update an existing product
 *     description: Updates product details. Admin authentication is required.
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB product ID.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Updated Wireless Headphones
 *               description:
 *                 type: string
 *                 example: Updated product description.
 *               price:
 *                 type: number
 *                 minimum: 0
 *                 example: 2999
 *               category:
 *                 type: string
 *                 example: Electronics
 *               stock:
 *                 type: integer
 *                 minimum: 0
 *                 example: 40
 *               image:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *                 example: true
 *     responses:
 *       200:
 *         description: Product updated successfully.
 *       400:
 *         description: Invalid product ID or update data.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Admin access required.
 *       404:
 *         description: Product not found.
 *       500:
 *         description: Unable to update product.
 */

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

/**
 * @swagger
 * /api/products/{id}:
 *   delete:
 *     summary: Deactivate a product
 *     description: Soft-deletes a product by setting isActive to false. Admin authentication is required.
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB product ID.
 *     responses:
 *       200:
 *         description: Product deactivated successfully.
 *       400:
 *         description: Invalid product ID.
 *       401:
 *         description: Authentication required or token invalid.
 *       403:
 *         description: Admin access required.
 *       404:
 *         description: Product not found.
 *       500:
 *         description: Unable to delete product.
 */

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
