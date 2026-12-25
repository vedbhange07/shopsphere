
const express = require("express");
const request = require("supertest");

const app = require("../app");
const errorHandler = require("../middleware/errorMiddleware");

describe("ShopSphere Error Middleware Tests", () => {

    test("Unknown routes should return 404 JSON response", async () => {
        const response = await request(app)
            .get("/api/unknown-route");

        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe("Route not found");
    });

    test("Internal errors should return 500", async () => {
        const testApp = express();

        testApp.get("/test-error", (req, res, next) => {
            next(new Error("Sensitive internal error"));
        });

        testApp.use(errorHandler);

        const response = await request(testApp)
            .get("/test-error");

        expect(response.statusCode).toBe(500);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe("Internal Server Error");
    });

    test("Internal error details should not leak in response", async () => {
        const testApp = express();

        testApp.get("/test-error", (req, res, next) => {
            next(new Error("Database password leaked"));
        });

        testApp.use(errorHandler);

        const response = await request(testApp)
            .get("/test-error");

        expect(JSON.stringify(response.body))
            .not.toContain("Database password leaked");

        expect(JSON.stringify(response.body))
            .not.toContain("stack");
    });
    test("Mongoose validation errors should return 400", async () => {
    const testApp = express();

    testApp.get("/test-error", (req, res, next) => {
        const error = new Error("Invalid email");
        error.name = "ValidationError";
        next(error);
    });

    testApp.use(errorHandler);

    const response = await request(testApp).get("/test-error");

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Validation failed");
});

test("MongoDB duplicate key errors should return 409", async () => {
    const testApp = express();

    testApp.get("/test-error", (req, res, next) => {
        const error = new Error("Duplicate email");
        error.code = 11000;
        next(error);
    });

    testApp.use(errorHandler);

    const response = await request(testApp).get("/test-error");

    expect(response.statusCode).toBe(409);
    expect(response.body.message).toBe("Duplicate value already exists");
});

test("Mongoose CastError should return 400", async () => {
    const testApp = express();

    testApp.get("/test-error", (req, res, next) => {
        const error = new Error("Invalid ObjectId");
        error.name = "CastError";
        next(error);
    });

    testApp.use(errorHandler);

    const response = await request(testApp).get("/test-error");

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid resource identifier");
});

test("Invalid JSON should return 400", async () => {
    const testApp = express();

    testApp.use(express.json());

    testApp.post("/test-error", (req, res) => {
        res.json({ success: true });
    });

    testApp.use(errorHandler);

    const response = await request(testApp)
        .post("/test-error")
        .set("Content-Type", "application/json")
        .send('{"name":');

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid JSON request body");
});

});
