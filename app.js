
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const compression = require("compression");

const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const productRoutes = require("./routes/productRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const errorHandler = require("./middleware/errorMiddleware");
const { apiLimiter } = require("./middleware/rateLimitMiddleware");

const app = express();
// Trust the single reverse proxy in front of the app (Render)
app.set("trust proxy", 1);

// Compress HTTP responses
app.use(compression());

const allowedOrigins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(",").map(origin => origin.trim())
    : ["http://localhost:5173"];

app.use(express.json({ limit: "10kb" }));

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

app.use(helmet());

app.use(morgan(
    process.env.NODE_ENV === "production" ? "combined" : "dev"
));

// Apply global rate limiting to API routes, excluding health checks
app.use("/api", (req, res, next) => {
    if (req.path === "/health") {
        return next();
    }

    return apiLimiter(req, res, next);
});



// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);


// Health Check
app.get("/api/health", (req, res) => {
    const mongoose = require("mongoose");

    res.status(200).json({
        success: true,
        message: "ShopSphere API is running!",
        database: mongoose.connection.readyState === 1
            ? "Connected"
            : "Disconnected"
    });
});
// Handle unknown routes
app.use((req, res, next) => {
    const error = new Error("Route not found");
    error.statusCode = 404;
    next(error);
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;

