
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
const deprecationMiddleware = require("./middleware/deprecationMiddleware");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");
const monitoringMiddleware = require("./middleware/monitoringMiddleware");
const monitoringRoutes = require("./routes/monitoringRoutes");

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

// API Performance Monitoring
app.use(monitoringMiddleware);

// Swagger API Documentation
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Apply global rate limiting to API routes, excluding health checks
app.use("/api", (req, res, next) => {
    if (req.path === "/health") {
        return next();
    }

    return apiLimiter(req, res, next);
});


// Legacy API Routes (Deprecated)
app.use("/api/auth", deprecationMiddleware("/api/v1"), authRoutes);
app.use("/api/admin", deprecationMiddleware("/api/v1"), adminRoutes);
app.use("/api/products", deprecationMiddleware("/api/v1"), productRoutes);
app.use("/api/cart", deprecationMiddleware("/api/v1"), cartRoutes);
app.use("/api/orders", deprecationMiddleware("/api/v1"), orderRoutes);
app.use("/api/payments", deprecationMiddleware("/api/v1"), paymentRoutes);
app.use("/api/monitoring", deprecationMiddleware("/api/v1"), monitoringRoutes);


// Version 1 API Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/cart", cartRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/payments", paymentRoutes);
app.use("/api/v1/monitoring", monitoringRoutes);

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Check API health
 *     description: Returns the API status and MongoDB connection status.
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: API is running successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: ShopSphere API is running!
 *                 database:
 *                   type: string
 *                   example: Connected
 */

// Health Check
app.get("/api/health", (req, res) => {
    const mongoose = require("mongoose");

    const isDatabaseConnected =
        mongoose.connection.readyState === 1;

    res.status(isDatabaseConnected ? 200 : 503).json({
        success: isDatabaseConnected,
        message: isDatabaseConnected
            ? "ShopSphere API is running!"
            : "ShopSphere database is unavailable",
        database: isDatabaseConnected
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

