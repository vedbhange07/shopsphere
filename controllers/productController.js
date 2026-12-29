
const Product = require("../models/Product");
const { validationResult } = require("express-validator");
const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};
const invalidateProductCache = require("../utils/productCache");
// CREATE PRODUCT - ADMIN
const createProduct = async (req, res) => {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const { name, description, price, category, stock, image } = req.body;

        const product = await Product.create({
            name,
            description,
            price,
            category,
            stock,
            image
        });

        await invalidateProductCache();

        res.status(201).json({
            success: true,
            message: "Product created successfully",
            product
        });

    } catch (error) {
        console.error("Create Product Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to create product"
        });
    }
};

// GET ALL ACTIVE PRODUCTS - PUBLIC

const getProducts = async (req, res) => {
    try {
        const {
            search,
            category,
            minPrice,
            maxPrice,
            sort,
            page = 1,
            limit = 10
        } = req.query;

        // Build product filter
        const filter = {
            isActive: true
        };

        // Search products by name
        if (search) {
           filter.name = {
            $regex: escapeRegex(search),
            $options: "i"
        };
}

        // Filter by category
        if (category) {
            filter.category = category.toLowerCase();
        }

        // Filter by price range
        if (minPrice !== undefined || maxPrice !== undefined) {
            filter.price = {};

            if (minPrice !== undefined) {
                filter.price.$gte = Number(minPrice);
            }

            if (maxPrice !== undefined) {
                filter.price.$lte = Number(maxPrice);
            }
        }

        // Validate price range
        if (
            (minPrice !== undefined &&
                (!Number.isFinite(Number(minPrice)) || Number(minPrice) < 0)) ||
            (maxPrice !== undefined &&
                (!Number.isFinite(Number(maxPrice)) || Number(maxPrice) < 0)) ||
            (minPrice !== undefined && maxPrice !== undefined &&
                Number(minPrice) > Number(maxPrice))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid price range"
            });
        }

        // Validate pagination
        const pageNumber = Number(page);
        const limitNumber = Number(limit);

        if (
            !Number.isInteger(pageNumber) ||
            !Number.isInteger(limitNumber) ||
            pageNumber < 1 ||
            limitNumber < 1 ||
            limitNumber > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination. Page must be positive and limit must be between 1 and 100."
            });
        }

        // Sorting options
        const sortOptions = {
            price_asc: { price: 1 },
            price_desc: { price: -1 },
            newest: { createdAt: -1 },
            oldest: { createdAt: 1 }
        };

        const sortOrder = sortOptions[sort] || sortOptions.newest;

        // Pagination calculation
        const skip = (pageNumber - 1) * limitNumber;

        // Fetch products and total count
        const [products, totalProducts] = await Promise.all([
            Product.find(filter)
                .sort(sortOrder)
                .skip(skip)
                .limit(limitNumber),

            Product.countDocuments(filter)
        ]);

        res.status(200).json({
            success: true,
            count: products.length,
            totalProducts,
            currentPage: pageNumber,
            totalPages: Math.ceil(totalProducts / limitNumber),
            products
        });

    } catch (error) {
        console.error("Get Products Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch products"
        });
    }
};


// GET SINGLE PRODUCT - PUBLIC
const getProductById = async (req, res) => {
    try {
        const product = await Product.findOne({
            _id: req.params.id,
            isActive: true
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.status(200).json({
            success: true,
            product
        });

    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        console.error("Get Product Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch product"
        });
    }
};

// UPDATE PRODUCT - ADMIN
const updateProduct = async (req, res) => {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        // Only allow these fields to be updated
        const { name, description, price, category, stock, image, isActive } = req.body;

        const updateData = {};

        if (name !== undefined) updateData.name = name;
        if (description !== undefined) updateData.description = description;
        if (price !== undefined) updateData.price = price;
        if (category !== undefined) updateData.category = category;
        if (stock !== undefined) updateData.stock = stock;
        if (image !== undefined) updateData.image = image;
        if (isActive !== undefined) updateData.isActive = isActive;

        const product = await Product.findByIdAndUpdate(
            req.params.id,
            updateData,
            {
                new: true,
                runValidators: true
            }
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        await invalidateProductCache();

        res.status(200).json({
            success: true,
            message: "Product updated successfully",
            product
        });

    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        console.error("Update Product Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update product"
        });
    }
};

// DELETE PRODUCT - ADMIN
// Soft delete: mark product inactive instead of removing it
const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            { isActive: false },
            {
                new: true,
                runValidators: true
            }
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        await invalidateProductCache();

        res.status(200).json({
            success: true,
            message: "Product deactivated successfully"
        });

    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        console.error("Delete Product Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to delete product"
        });
    }
};

module.exports = {
    createProduct,
    getProducts,
    getProductById,
    updateProduct,
    deleteProduct
};
