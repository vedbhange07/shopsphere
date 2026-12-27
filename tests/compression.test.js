
const express = require("express");
const compression = require("compression");
const request = require("supertest");

describe("HTTP Response Compression", () => {
    const app = express();

    app.use(compression());

    app.get("/test-compression", (req, res) => {
        res.json({
            success: true,
            data: "ShopSphere response optimization test ".repeat(100)
        });
    });

    test("Should compress large responses when the client supports gzip", async () => {
        const response = await request(app)
            .get("/test-compression")
            .set("Accept-Encoding", "gzip");

        expect(response.statusCode).toBe(200);
        expect(response.headers["content-encoding"]).toBe("gzip");
        expect(response.body.success).toBe(true);
    });

    test("Should return a normal response when gzip is not accepted", async () => {
        const response = await request(app)
            .get("/test-compression")
            .set("Accept-Encoding", "identity");

        expect(response.statusCode).toBe(200);
        expect(response.headers["content-encoding"]).toBeUndefined();
        expect(response.body.success).toBe(true);
    });
});
