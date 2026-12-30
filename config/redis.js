
const Redis = require("ioredis");

const redisOptions = {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
    lazyConnect: true,
    maxRetriesPerRequest: 1,

    retryStrategy(times) {
        return Math.min(times * 1000, 5000);
    }
};

// Optional Redis authentication
if (process.env.REDIS_PASSWORD?.trim()) {
    redisOptions.password = process.env.REDIS_PASSWORD;
}

// Optional Redis TLS
if (process.env.REDIS_TLS === "true") {
    redisOptions.tls = {};
}

const redis = new Redis(redisOptions);

redis.on("connect", () => {
    console.log("Redis connected successfully.");
});

redis.on("error", (error) => {
    console.error("Redis error:", error.message);
});

const connectRedis = async () => {
    try {
        await redis.connect();
        await redis.ping();

        console.log("Redis connection verified.");
        return true;
    } catch (error) {
        console.error("Redis connection failed:", error.message);
        return false;
    }
};

const disconnectRedis = async () => {
    if (redis.status !== "end") {
        await redis.quit();
        console.log("Redis connection closed.");
    }
};

module.exports = {
    redis,
    connectRedis,
    disconnectRedis
};
