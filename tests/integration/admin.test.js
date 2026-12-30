
const request = require("supertest");
const app = require("../../app");

const User = require("../../models/User");

describe("Admin API Integration Tests", () => {
    let admin;
    let customer;
    let adminToken;
    let customerToken;

    const createUser = async (role) => {
        return await User.create({
            name: `Test ${role}`,
            email: `admin-test-${role}@example.com`,
            password: "Password123!",
            role
        });
    };

    const loginAndGetToken = async (email) => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email,
                password: "Password123!"
            });

        return response.body.token;
    };

    beforeAll(async () => {
        admin = await createUser("admin");
        customer = await createUser("customer");

        adminToken = await loginAndGetToken(admin.email);
        customerToken = await loginAndGetToken(customer.email);
    });

    afterAll(async () => {
        await User.deleteMany({
            _id: { $in: [admin?._id, customer?._id].filter(Boolean) }
        });
    });

    test("Admin should successfully retrieve dashboard", async () => {
        const response = await request(app)
            .get("/api/admin/dashboard")
            .set("Authorization", `Bearer ${adminToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.admin.id).toBe(admin._id.toString());
        expect(response.body.admin.name).toBe(admin.name);
        expect(response.body.admin.email).toBe(admin.email);
        expect(response.body.admin.role).toBe("admin");
    });

    test("Unauthenticated user should not access admin dashboard", async () => {
        const response = await request(app)
            .get("/api/admin/dashboard");

        expect(response.statusCode).toBe(401);
    });

    test("Customer should not access admin dashboard", async () => {
        const response = await request(app)
            .get("/api/admin/dashboard")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.statusCode).toBe(403);
    });
});
