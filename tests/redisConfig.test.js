
jest.mock("ioredis", () =>
    jest.fn().mockImplementation(() => ({
        on: jest.fn()
    }))
);

describe("Redis Configuration", () => {
    const originalEnv = {};

    beforeEach(() => {
        [
            "REDIS_HOST",
            "REDIS_PORT",
            "REDIS_PASSWORD",
            "REDIS_TLS"
        ].forEach((key) => {
            originalEnv[key] = process.env[key];
        });

        delete process.env.REDIS_HOST;
        delete process.env.REDIS_PORT;
        delete process.env.REDIS_PASSWORD;
        delete process.env.REDIS_TLS;

        jest.resetModules();
    });

    afterEach(() => {
        Object.entries(originalEnv).forEach(([key, value]) => {
            if (value === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = value;
            }
        });
    });

    test("should use local Redis defaults", () => {
        const Redis = require("ioredis");

        require("../config/redis");

        expect(Redis).toHaveBeenCalledWith(
            expect.objectContaining({
                host: "127.0.0.1",
                port: 6379,
                lazyConnect: true,
                maxRetriesPerRequest: 1
            })
        );

        const options = Redis.mock.calls[0][0];

        expect(options.password).toBeUndefined();
        expect(options.tls).toBeUndefined();
    });

    test("should configure Redis password when provided", () => {
        process.env.REDIS_PASSWORD = "test-password";

        const Redis = require("ioredis");

        require("../config/redis");

        expect(Redis).toHaveBeenCalledWith(
            expect.objectContaining({
                password: "test-password"
            })
        );
    });

    test("should enable TLS when configured", () => {
        process.env.REDIS_TLS = "true";

        const Redis = require("ioredis");

        require("../config/redis");

        expect(Redis).toHaveBeenCalledWith(
            expect.objectContaining({
                tls: {}
            })
        );
    });
});
