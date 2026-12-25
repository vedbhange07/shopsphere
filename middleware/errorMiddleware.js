
const errorHandler = (err, req, res, next) => {
    console.error("Application Error:", err);

    if (res.headersSent) {
        return next(err);
    }

    let statusCode = err.statusCode || err.status || 500;
    let message = err.message || "Something went wrong";

    // Mongoose validation error
    if (err.name === "ValidationError") {
        statusCode = 400;
        message = "Validation failed";
    }

    // MongoDB duplicate key error
    else if (err.code === 11000) {
        statusCode = 409;
        message = "Duplicate value already exists";
    }

    // Mongoose invalid ObjectId error
    else if (err.name === "CastError") {
        statusCode = 400;
        message = "Invalid resource identifier";
    }

    // Invalid JSON request body
    else if (err.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Invalid JSON request body";
    }

    // Hide internal server error details
    if (statusCode >= 500) {
        statusCode = 500;
        message = "Internal Server Error";
    }

    res.status(statusCode).json({
        success: false,
        message
    });
};

module.exports = errorHandler;
