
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

const updatePaymentStatus = async (req, res) => {
    const session = await Payment.startSession();

    try {
        const { paymentStatus } = req.body;

        let updatedPayment;

        await session.withTransaction(async () => {
            const payment = await Payment.findById(
                req.params.id
            ).session(session);

            if (!payment) {
                const error = new Error("Payment not found.");
                error.statusCode = 404;
                throw error;
            }

            // Define allowed payment status transitions
            const allowedTransitions = {
                pending: ["paid", "failed"],
                paid: ["refunded"],
                failed: [],
                refunded: []
            };

            const currentStatus = payment.paymentStatus;

            // Validate status transition
            if (
                !allowedTransitions[currentStatus].includes(paymentStatus)
            ) {
                const error = new Error(
                    `Invalid payment status transition from ${currentStatus} to ${paymentStatus}.`
                );

                error.statusCode = 400;
                throw error;
            }

            // Find related order
            const order = await Order.findById(
                payment.order
            ).session(session);

            if (!order) {
                const error = new Error("Related order not found.");
                error.statusCode = 404;
                throw error;
            }

            // Update payment status
            payment.paymentStatus = paymentStatus;

            // Synchronize order payment status
            order.paymentStatus = paymentStatus;

            await payment.save({ session });
            await order.save({ session });

            updatedPayment = payment;
        });

        return res.status(200).json({
            success: true,
            message: "Payment status updated successfully.",
            payment: updatedPayment
        });

    } catch (error) {
        console.error("Update Payment Status Error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Unable to update payment status."
        });

    } finally {
        await session.endSession();
    }
};

const getMyPayments = async (req, res) => {
    try {
        const payments = await Payment.find({
            user: req.user._id
        })
            .populate("order", "totalAmount orderStatus")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: payments.length,
            payments
        });

    } catch (error) {
        console.error("Get My Payments Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve payment history."
        });
    }
};

const getPaymentById = async (req, res) => {
    try {
        const payment = await Payment.findOne({
            _id: req.params.id,
            user: req.user._id
        }).populate("order", "totalAmount orderStatus");

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found."
            });
        }

        return res.status(200).json({
            success: true,
            payment
        });

    } catch (error) {
        console.error("Get Payment By ID Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve payment details."
        });
    }
};

const getAllPayments = async (req, res) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const filter = {};

        // Filter by payment status
        if (req.query.paymentStatus) {
            filter.paymentStatus = req.query.paymentStatus;
        }

        const totalPayments = await Payment.countDocuments(filter);

        const payments = await Payment.find(filter)
            .populate("user", "name email")
            .populate("order", "totalAmount orderStatus")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        return res.status(200).json({
            success: true,
            totalPayments,
            currentPage: page,
            totalPages: Math.ceil(totalPayments / limit),
            payments
        });

    } catch (error) {
        console.error("Get All Payments Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve payments."
        });
    }
};




module.exports = {
    createPayment,
    updatePaymentStatus,
    getMyPayments,
    getPaymentById,
    getAllPayments
};
