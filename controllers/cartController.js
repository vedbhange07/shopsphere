
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

// ADD PRODUCT TO CART
const addToCart = async (req, res) => {
    try {
        const { productId, quantity = 1 } = req.body;

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        if (
            !Number.isInteger(quantity) ||
            quantity < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer"
            });
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found or inactive"
            });
        }

        let cart = await Cart.findOne({ user: req.user._id });

        if (!cart) {
            cart = new Cart({
                user: req.user._id,
                items: []
            });
        }

        const existingItem = cart.items.find(
            item => item.product.toString() === productId
        );

        const newQuantity = existingItem
            ? existingItem.quantity + quantity
            : quantity;

        if (newQuantity > product.stock) {
            return res.status(400).json({
                success: false,
                message: `Only ${product.stock} units are available`
            });
        }

        if (existingItem) {
            existingItem.quantity = newQuantity;
        } else {
            cart.items.push({
                product: product._id,
                quantity
            });
        }

        await cart.save();

        await cart.populate("items.product");

        return res.status(200).json({
            success: true,
            message: "Product added to cart successfully",
            cart
        });
    } catch (error) {
        console.error("Add To Cart Error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Cart creation conflict. Please try again."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to add product to cart"
        });
    }
};

// GET CUSTOMER CART

const getCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({
            user: req.user._id
        }).populate("items.product");

        if (!cart || cart.items.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Your cart is empty",
                count: 0,
                subtotal: 0,
                items: []
            });
        }

        let subtotal = 0;

        const items = cart.items.map(item => {
            const product = item.product;

            const isAvailable =
                Boolean(product) &&
                product.isActive &&
                product.stock >= item.quantity;

            const itemSubtotal =
                product && product.isActive
                    ? product.price * item.quantity
                    : 0;

            subtotal += itemSubtotal;

            return {
                product: product
                    ? {
                        _id: product._id,
                        name: product.name,
                        price: product.price,
                        stock: product.stock,
                        isActive: product.isActive
                    }
                    : null,
                quantity: item.quantity,
                itemSubtotal,
                available: isAvailable,
                availabilityMessage: !product
                    ? "Product no longer exists"
                    : !product.isActive
                        ? "Product is inactive"
                        : product.stock < item.quantity
                            ? `Only ${product.stock} units are currently available`
                            : "Available"
            };
        });

        return res.status(200).json({
            success: true,
            count: items.length,
            subtotal: Number(subtotal.toFixed(2)),
            items
        });

    } catch (error) {
        console.error("Get Cart Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch cart"
        });
    }
};


// UPDATE CART ITEM QUANTITY
const updateCartItem = async (req, res) => {
    try {
        const { productId } = req.params;
        const { quantity } = req.body;

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer"
            });
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found or inactive"
            });
        }

        if (quantity > product.stock) {
            return res.status(400).json({
                success: false,
                message: `Only ${product.stock} units are available`
            });
        }

        const cart = await Cart.findOne({
            user: req.user._id
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found"
            });
        }

        const item = cart.items.find(
            entry => entry.product.toString() === productId
        );

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Product not found in cart"
            });
        }

        item.quantity = quantity;

        await cart.save();
        await cart.populate("items.product");

        return res.status(200).json({
            success: true,
            message: "Cart quantity updated successfully",
            cart
        });
    } catch (error) {
        console.error("Update Cart Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update cart"
        });
    }
};

// REMOVE PRODUCT FROM CART
const removeCartItem = async (req, res) => {
    try {
        const { productId } = req.params;

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const cart = await Cart.findOne({
            user: req.user._id
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found"
            });
        }

        const originalLength = cart.items.length;

        cart.items = cart.items.filter(
            item => item.product.toString() !== productId
        );

        if (cart.items.length === originalLength) {
            return res.status(404).json({
                success: false,
                message: "Product not found in cart"
            });
        }

        await cart.save();

        return res.status(200).json({
            success: true,
            message: "Product removed from cart"
        });
    } catch (error) {
        console.error("Remove Cart Item Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to remove product from cart"
        });
    }
};

// CLEAR CART
const clearCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({
            user: req.user._id
        });

        if (!cart) {
            return res.status(200).json({
                success: true,
                message: "Cart is already empty"
            });
        }

        cart.items = [];
        await cart.save();

        return res.status(200).json({
            success: true,
            message: "Cart cleared successfully"
        });
    } catch (error) {
        console.error("Clear Cart Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to clear cart"
        });
    }
};

module.exports = {
    addToCart,
    getCart,
    updateCartItem,
    removeCartItem,
    clearCart
};
