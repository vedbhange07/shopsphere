
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

// CREATE ORDER
const createOrder = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { shippingAddress } = req.body;

        if (!shippingAddress) {
            return res.status(400).json({
                success: false,
                message: "Shipping address is required."
            });
        }

        let createdOrder;

        await session.withTransaction(async () => {
            // Find customer's cart
            const cart = await Cart.findOne({
                user: req.user._id
            }).session(session);

            if (!cart || cart.items.length === 0) {
                const error = new Error("Your cart is empty.");
                error.statusCode = 400;
                throw error;
            }

            const orderItems = [];
            let totalAmount = 0;

            // Validate products and deduct stock
            for (const cartItem of cart.items) {
                const product = await Product.findOne({
                    _id: cartItem.product,
                    isActive: true
                }).session(session);

                if (!product) {
                    const error = new Error(
                        "One or more products are unavailable."
                    );
                    error.statusCode = 400;
                    throw error;
                }

                if (product.stock < cartItem.quantity) {
                    const error = new Error(
                        `Insufficient stock for ${product.name}.`
                    );
                    error.statusCode = 400;
                    throw error;
                }

                // Conditional update prevents overselling
                const updatedProduct = await Product.findOneAndUpdate(
                    {
                        _id: product._id,
                        isActive: true,
                        stock: { $gte: cartItem.quantity }
                    },
                    {
                        $inc: { stock: -cartItem.quantity }
                    },
                    {
                        new: true,
                        session
                    }
                );

                if (!updatedProduct) {
                    const error = new Error(
                        `Stock changed for ${product.name}. Please try again.`
                    );
                    error.statusCode = 409;
                    throw error;
                }

                const itemTotal = product.price * cartItem.quantity;

                orderItems.push({
                    product: product._id,
                    name: product.name,
                    price: product.price,
                    quantity: cartItem.quantity,
                    itemTotal
                });

                totalAmount += itemTotal;
            }

            // Create order
            const orders = await Order.create(
                [
                    {
                        user: req.user._id,
                        items: orderItems,
                        shippingAddress,
                        totalAmount
                    }
                ],
                { session }
            );

            createdOrder = orders[0];

            // Clear cart only inside the transaction
            const cartUpdate = await Cart.updateOne(
                { _id: cart._id },
                { $set: { items: [] } },
                { session }
            );

            if (cartUpdate.matchedCount !== 1) {
                const error = new Error(
                    "Could not clear the cart."
                );
                error.statusCode = 409;
                throw error;
            }
        });

        return res.status(201).json({
            success: true,
            message: "Order placed successfully.",
            order: createdOrder
        });

    } catch (error) {
        console.error("Create Order Error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to create order."
        });

    } finally {
        await session.endSession();
    }
};

module.exports = {
    createOrder
};
