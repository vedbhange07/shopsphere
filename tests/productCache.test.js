
jest.mock("../config/redis", () => ({
    redis: {
        status: "ready",
        incr: jest.fn()
    }
}));

const { redis } = require("../config/redis");
const invalidateProductCache = require("../utils/productCache");

describe("Product Cache Invalidation Unit Tests", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        redis.status = "ready";
        redis.incr.mockResolvedValue(1);
    });

    test("Should increment cache version when Redis is ready", async () => {
        await invalidateProductCache();

        expect(redis.incr).toHaveBeenCalledWith("products:list:version");
        expect(redis.incr).toHaveBeenCalledTimes(1);
    });

    test("Should skip invalidation when Redis is unavailable", async () => {
        redis.status = "wait";

        const consoleSpy = jest
            .spyOn(console, "warn")
            .mockImplementation(() => {});

        await invalidateProductCache();

        expect(redis.incr).not.toHaveBeenCalled();
        expect(consoleSpy).toHaveBeenCalledWith(
            "Product cache invalidation skipped: Redis unavailable."
        );

        consoleSpy.mockRestore();
    });

    test("Should handle Redis errors without throwing", async () => {
        redis.incr.mockRejectedValueOnce(
            new Error("Redis connection failed")
        );

        const consoleSpy = jest
            .spyOn(console, "error")
            .mockImplementation(() => {});

        await expect(invalidateProductCache()).resolves.toBeUndefined();

        expect(consoleSpy).toHaveBeenCalledWith(
            "Product cache invalidation error:",
            "Redis connection failed"
        );

        consoleSpy.mockRestore();
    });
});
