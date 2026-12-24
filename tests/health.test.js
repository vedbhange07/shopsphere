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

});