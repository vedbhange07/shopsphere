
const Payment = require("../models/Payment");
const Order = require("../models/Order");

// CREATE PAYMENT
const createPayment = async (req, res) => {
    try {
        const { orderId, paymentMethod } = req.body;

        // Find customer's order
        const order = await Order.findOne({
            _id: orderId,
            user: req.user._id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        // Prevent duplicate payments
        const existingPayment = await Payment.findOne({
            order: orderId
        });

        if (existingPayment) {
            return res.status(400).json({
                success: false,
                message: "Payment already exists for this order."
            });
        }

        // Create payment record
        const payment = await Payment.create({
            user: req.user._id,
            order: orderId,
            amount: order.totalAmount,
            paymentMethod,
            paymentStatus: "pending"
        });

        return res.status(201).json({
            success: true,
            message: "Payment created successfully.",
            payment
        });

    } catch (error) {
        console.error("Create Payment Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create payment."
        });
    }
};

module.exports = {
    createPayment
};
