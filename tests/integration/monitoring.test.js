
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../../app");

const User = require("../../models/User");
const { resetMetrics } = require("../../utils/monitoringService");

describe("Monitoring API Integration Tests", () => {
    let admin;
    let customer;
    let adminToken;
    let customerToken;

    const password = "TestPass123";

    const uniqueEmail = (role) =>
        `monitoring-${role}-${new mongoose.Types.ObjectId()}@test.com`;

    const createUser = async (role) => {
        return User.create({
            name: `Monitoring Test ${role}`,
            email: uniqueEmail(role),
            password,
            role
        });
    };

    const loginAndGetToken = async (email) => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({ email, password });

        expect(response.statusCode).toBe(200);
        return response.body.token;
    };

    beforeAll(async () => {
        admin = await createUser("admin");
        customer = await createUser("customer");

        adminToken = await loginAndGetToken(admin.email);
        customerToken = await loginAndGetToken(customer.email);

        resetMetrics();
    });

    beforeEach(() => {
        resetMetrics();
    });

    afterAll(async () => {
        await User.deleteMany({
            _id: {
                $in: [admin?._id, customer?._id].filter(Boolean)
            }
        });
    });

    test("Admin should successfully retrieve API metrics", async () => {
        const response = await request(app)
            .get("/api/v1/monitoring/metrics")
            .set("Authorization", `Bearer ${adminToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.metrics).toBeDefined();
        expect(response.body.metrics.totalRequests).toBeDefined();
        expect(response.body.metrics.averageResponseTime).toBeDefined();
        expect(response.body.metrics.endpoints).toBeDefined();
    });

    test("Unauthenticated user should not access monitoring metrics", async () => {
        const response = await request(app)
            .get("/api/v1/monitoring/metrics");

        expect(response.statusCode).toBe(401);
    });

    test("Customer should not access monitoring metrics", async () => {
        const response = await request(app)
            .get("/api/v1/monitoring/metrics")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.statusCode).toBe(403);
    });

    test("Legacy monitoring API should return deprecation headers", async () => {
        const response = await request(app)
            .get("/api/monitoring/metrics")
            .set("Authorization", `Bearer ${adminToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.headers.deprecation).toBe("@1798416000");
        expect(response.headers.link).toBe(
        "</api/v1/monitoring/metrics>; rel=\"successor-version\""        );
    });

    test("V1 monitoring API should not return deprecation headers", async () => {
        const response = await request(app)
            .get("/api/v1/monitoring/metrics")
            .set("Authorization", `Bearer ${adminToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.headers.deprecation).toBeUndefined();
        expect(response.headers.link).toBeUndefined();
    });
});
