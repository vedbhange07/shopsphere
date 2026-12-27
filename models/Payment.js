
const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: true,
            unique: true
        },

        amount: {
            type: Number,
            required: true,
            min: 0
        },

        paymentMethod: {
            type: String,
            enum: ["cod", "card", "upi", "netbanking"],
            required: true
        },

        paymentStatus: {
            type: String,
            enum: ["pending", "paid", "failed", "refunded"],
            default: "pending"
        },

        transactionId: {
            type: String,
            trim: true,
            default: null
        }
    },
    {
        timestamps: true
    }
);
// Query performance indexes
paymentSchema.index({ user: 1, createdAt: -1 });
paymentSchema.index({ createdAt: -1 });
paymentSchema.index({ paymentStatus: 1, createdAt: -1 });

module.exports = mongoose.model("Payment", paymentSchema);
