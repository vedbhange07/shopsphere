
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

});
