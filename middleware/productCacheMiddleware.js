const { redis } = require("../config/redis");

const productCacheMiddleware = async (req, res, next) => {
    // Skip caching if Redis is not connected
    if (redis.status !== "ready") {
        res.set("X-Cache", "BYPASS");
        return next();
    }

    try {
        // Include all supported query parameters in the cache key
        const query = {
            search: req.query.search || "",
            category: req.query.category || "",
            minPrice: req.query.minPrice || "",
            maxPrice: req.query.maxPrice || "",
            page: req.query.page || "1",
            limit: req.query.limit || "10",
            sort: req.query.sort || ""
        };

        // Read current cache version
        const version = await redis.get("products:list:version") || "0";

        const cacheKey = `products:list:v${version}:${JSON.stringify(query)}`;

        // Check Redis for cached response
        const cachedData = await redis.get(cacheKey);

        if (cachedData) {
            res.set("X-Cache", "HIT");

            return res.status(200).json(JSON.parse(cachedData));
        }

        // Cache miss: allow controller to fetch from MongoDB
        res.set("X-Cache", "MISS");

        const originalJson = res.json.bind(res);

        res.json = (body) => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
                redis.set(cacheKey, JSON.stringify(body), "EX", 60)
                    .catch((error) => {
                        console.error("Product cache error:", error.message);
                    });
            }

            return originalJson(body);
        };

        next();

    } catch (error) {
        // Redis failure should not stop product requests
        console.error("Product cache middleware error:", error.message);

        res.set("X-Cache", "BYPASS");
        next();
    }
};

module.exports = productCacheMiddleware;