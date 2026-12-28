
const { recordRequest } = require("../utils/monitoringService");

const monitoringMiddleware = (req, res, next) => {
    // Exclude non-API requests and health checks
    if (
        !req.originalUrl.startsWith("/api/") ||
        req.originalUrl.split("?")[0] === "/api/health"
    ) {
        return next();
    }

    const startTime = process.hrtime.bigint();

    res.on("finish", () => {
        const endTime = process.hrtime.bigint();

        const responseTime =
            Number(endTime - startTime) / 1e6;

        const routePath = req.route?.path;

        const endpoint = routePath
            ? `${req.baseUrl}${routePath}`
            : req.path.replace(
                /\/[a-f\d]{24}(?=\/|$)/gi,
                "/:id"
            );

        recordRequest(
            req.method,
            endpoint,
            res.statusCode,
            responseTime
        );
    });

    next();
};

module.exports = monitoringMiddleware;
