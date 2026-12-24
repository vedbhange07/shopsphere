
const errorHandler = (err, req, res, next) => {
    console.error("Application Error:", err);

    if (res.headersSent) {
        return next(err);
    }

    const statusCode = err.statusCode || err.status || 500;

    res.status(statusCode).json({
        success: false,
        message:
            statusCode === 500
                ? "Internal Server Error"
                : err.message || "Something went wrong"
    });
};

module.exports = errorHandler;
