const { redis } = require("../config/redis");

const invalidateProductCache = async () => {
    try {
        // Skip invalidation if Redis is unavailable
        if (redis.status !== "ready") {
            console.warn("Product cache invalidation skipped: Redis unavailable.");
            return;
        }

        // Increment version so old cache entries are no longer used
        await redis.incr("products:list:version");

        console.log("Product list cache invalidated.");

    } catch (error) {
        // Cache errors must not interrupt product operations
        console.error("Product cache invalidation error:", error.message);
    }
};

module.exports = invalidateProductCache;