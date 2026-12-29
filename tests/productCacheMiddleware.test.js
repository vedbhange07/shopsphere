
jest.mock("../config/redis", () => ({
    redis: {
        status: "ready",
        get: jest.fn(),
        set: jest.fn()
    }
}));

const { redis } = require("../config/redis");
const productCacheMiddleware = require("../middleware/productCacheMiddleware");

describe("Product Cache Middleware Unit Tests", () => {
    let req;
    let res;
    let next;

    beforeEach(() => {
        jest.clearAllMocks();

        redis.status = "ready";

        req = {
            query: {}
        };

        res = {
            statusCode: 200,
            set: jest.fn(),
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        };

        next = jest.fn();
        redis.set.mockResolvedValue("OK");
    });

    test("Should bypass cache when Redis is unavailable", async () => {
        redis.status = "wait";

        await productCacheMiddleware(req, res, next);

        expect(res.set).toHaveBeenCalledWith("X-Cache", "BYPASS");
        expect(next).toHaveBeenCalledTimes(1);
        expect(redis.get).not.toHaveBeenCalled();
    });

    test("Should return cached response on cache HIT", async () => {
        const cachedResponse = {
            success: true,
            products: [{ name: "Test Product" }]
        };

        redis.get
            .mockResolvedValueOnce("1")
            .mockResolvedValueOnce(JSON.stringify(cachedResponse));

        await productCacheMiddleware(req, res, next);

        expect(res.set).toHaveBeenCalledWith("X-Cache", "HIT");
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(cachedResponse);
        expect(next).not.toHaveBeenCalled();
    });

    test("Should continue to controller on cache MISS", async () => {
        redis.get
            .mockResolvedValueOnce("1")
            .mockResolvedValueOnce(null);

        await productCacheMiddleware(req, res, next);

        expect(res.set).toHaveBeenCalledWith("X-Cache", "MISS");
        expect(next).toHaveBeenCalledTimes(1);
    });

    test("Should cache successful controller responses", async () => {
        redis.get
            .mockResolvedValueOnce("1")
            .mockResolvedValueOnce(null);

        await productCacheMiddleware(req, res, next);

        const responseBody = {
            success: true,
            products: [{ name: "Test Product" }]
        };

        res.json(responseBody);

        expect(redis.set).toHaveBeenCalledWith(
            expect.stringContaining("products:list:v1:"),
            JSON.stringify(responseBody),
            "EX",
            60
        );
    });

    test("Should not cache unsuccessful controller responses", async () => {
        redis.get
            .mockResolvedValueOnce("1")
            .mockResolvedValueOnce(null);

        await productCacheMiddleware(req, res, next);

        res.statusCode = 400;
        res.json({ success: false });

        expect(redis.set).not.toHaveBeenCalled();
    });

    test("Should bypass cache when Redis GET fails", async () => {
        redis.get.mockRejectedValueOnce(new Error("Redis unavailable"));

        await productCacheMiddleware(req, res, next);

        expect(res.set).toHaveBeenCalledWith("X-Cache", "BYPASS");
        expect(next).toHaveBeenCalledTimes(1);
    });

    test("Should include query parameters in the cache key", async () => {
        req.query = {
            search: "phone",
            category: "electronics",
            minPrice: "100",
            maxPrice: "1000",
            page: "2",
            limit: "5",
            sort: "price"
        };

        redis.get
            .mockResolvedValueOnce("1")
            .mockResolvedValueOnce(null);

        await productCacheMiddleware(req, res, next);

        const cacheKey = redis.get.mock.calls[1][0];

        expect(cacheKey).toContain('"search":"phone"');
        expect(cacheKey).toContain('"category":"electronics"');
        expect(cacheKey).toContain('"page":"2"');
        expect(cacheKey).toContain('"sort":"price"');
    });
});
