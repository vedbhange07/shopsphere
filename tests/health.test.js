const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../app");

describe("ShopSphere API Integration Tests", () => {

    test("GET /api/health should return 200", async () => {
        const response = await request(app).get("/api/health");

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe("ShopSphere API is running!");
    });

    test("Database connection should be active", () => {
        expect(mongoose.connection.readyState).toBe(1);
    });

    test("GET /api/health should return 503 when database is disconnected", async () => {
    const originalReadyState = mongoose.connection.readyState;

    try {
        mongoose.connection.readyState = 0;

        const response = await request(app).get("/api/health");

        expect(response.statusCode).toBe(503);
        expect(response.body.success).toBe(false);
        expect(response.body.database).toBe("Disconnected");
        expect(response.body.message).toBe(
            "ShopSphere database is unavailable"
        );
    } finally {
        mongoose.connection.readyState = originalReadyState;
    }
});

});