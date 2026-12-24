
const dotenv = require("dotenv");
dotenv.config();

const mongoose = require("mongoose");
const connectDB = require("./config/db");
const app = require("./app");
const validateEnv = require("./config/validateEnv");

let server;

const startServer = async () => {
    try {
        validateEnv();
        await connectDB();

        const PORT = process.env.PORT || 5001;

        server = app.listen(PORT, () => {
            console.log(`ShopSphere server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

const gracefulShutdown = (signal) => {
    console.log(`${signal} received. Shutting down gracefully...`);

    if (!server) {
        mongoose.disconnect().finally(() => process.exit(0));
        return;
    }

    server.close(async () => {
        console.log("HTTP server closed.");

        try {
            await mongoose.disconnect();
            console.log("MongoDB connection closed.");
            process.exit(0);
        } catch (error) {
            console.error("Shutdown error:", error.message);
            process.exit(1);
        }
    });
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

startServer();
