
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

// GET LOGGED-IN CUSTOMER'S ORDERS
const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({
            user: req.user._id
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        console.error("Get My Orders Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve your orders."
        });
    }
};

// GET SINGLE ORDER BY ID
const getOrderById = async (req, res) => {
    try {
        const order = await Order.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        return res.status(200).json({
            success: true,
            order
        });

    } catch (error) {
        console.error("Get Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve order."
        });
    }
};

// ADMIN: GET ALL ORDERS WITH PAGINATION
const getAllOrders = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const skip = (page - 1) * limit;

        const [orders, totalOrders] = await Promise.all([
            Order.find()
                .populate("user", "name email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),

            Order.countDocuments()
        ]);

        return res.status(200).json({
            success: true,
            count: orders.length,
            totalOrders,
            totalPages: Math.ceil(totalOrders / limit),
            currentPage: page,
            orders
        });

    } catch (error) {
        console.error("Get All Orders Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve orders."
        });
    }
};

 // ADMIN: UPDATE ORDER STATUS WITH TRANSITION VALIDATION
const updateOrderStatus = async (req, res) => {
    try {
        const { orderStatus } = req.body;

        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        // Define allowed status transitions
        const allowedTransitions = {
            pending: ["confirmed"],
            confirmed: ["processing"],
            processing: ["shipped"],
            shipped: ["delivered"],
            delivered: [],
            cancelled: []
        };

        const currentStatus = order.orderStatus;

        // Prevent invalid status transitions
        if (!allowedTransitions[currentStatus].includes(orderStatus)) {
            return res.status(400).json({
                success: false,
                message: `Invalid status transition from ${currentStatus} to ${orderStatus}.`
            });
        }

        // Update order status
        order.orderStatus = orderStatus;

        await order.save();

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully.",
            order
        });

    } catch (error) {
        console.error("Update Order Status Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update order status."
        });
    }
};


// CUSTOMER: CANCEL ORDER AND RESTORE PRODUCT STOCK
const cancelOrder = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        let cancelledOrder;

        await session.withTransaction(async () => {
            // Find order belonging to logged-in customer
            const order = await Order.findOne({
                _id: req.params.id,
                user: req.user._id
            }).session(session);

            if (!order) {
                const error = new Error("Order not found.");
                error.statusCode = 404;
                throw error;
            }

            // Only pending and confirmed orders can be cancelled
            if (!["pending", "confirmed"].includes(order.orderStatus)) {
                const error = new Error(
                    `Cannot cancel an order with status: ${order.orderStatus}.`
                );
                error.statusCode = 400;
                throw error;
            }

            // Restore stock for every product in the order
            for (const item of order.items) {
                const updatedProduct = await Product.findByIdAndUpdate(
                    item.product,
                    {
                        $inc: { stock: item.quantity }
                    },
                    {
                        new: true,
                        session
                    }
                );

                if (!updatedProduct) {
                    const error = new Error(
                        `Product ${item.name} was not found.`
                    );
                    error.statusCode = 409;
                    throw error;
                }
            }

            // Update order status
            order.orderStatus = "cancelled";
            await order.save({ session });

            cancelledOrder = order;
        });

        return res.status(200).json({
            success: true,
            message: "Order cancelled and product stock restored successfully.",
            order: cancelledOrder
        });

    } catch (error) {
        console.error("Cancel Order Error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "Unable to cancel order."
        });

    } finally {
        await session.endSession();
    }
};



module.exports = {
    createOrder,
    getMyOrders,
    getOrderById,
    getAllOrders,
    updateOrderStatus,
    cancelOrder
};