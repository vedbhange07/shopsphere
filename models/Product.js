
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Product name is required"],
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        description: {
            type: String,
            required: [true, "Product description is required"],
            trim: true,
            maxlength: 1000
        },

        price: {
            type: Number,
            required: [true, "Product price is required"],
            min: [0, "Price cannot be negative"]
        },

        category: {
            type: String,
            required: [true, "Product category is required"],
            trim: true,
            lowercase: true
        },

        stock: {
            type: Number,
            required: [true, "Product stock is required"],
            min: [0, "Stock cannot be negative"],
            default: 0
        },

        image: {
            type: String,
            trim: true,
            default: ""
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);
// Query performance index
productSchema.index({ isActive: 1, createdAt: -1 });

// Export Product model
const Product = mongoose.model("Product", productSchema);

module.exports = Product;
