
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../../app");

const User = require("../../models/User");

describe("Authentication API Integration Tests", () => {
    let customer;
    let inactiveUser;
    let customerToken;

    const password = "TestPass123";

    const registeredUserIds = [];

    const uniqueEmail = (prefix) =>
        `auth-${prefix}-${new mongoose.Types.ObjectId()}@test.com`;

    const createUser = async (name, email, isActive = true) => {
        return User.create({
            name,
            email,
            password,
            isActive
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
        customer = await createUser(
            "Authentication Customer",
            uniqueEmail("customer")
        );

        inactiveUser = await createUser(
            "Inactive Customer",
            uniqueEmail("inactive"),
            false
        );

        customerToken = await loginAndGetToken(customer.email);
    });

    afterAll(async () => {
        const fixtureIds = [
            customer?._id,
            inactiveUser?._id,
            ...registeredUserIds
        ].filter(Boolean);

        if (fixtureIds.length > 0) {
            await User.deleteMany({
                _id: { $in: fixtureIds }
            });
        }
    });

    // REGISTRATION TESTS

    test("User should register successfully", async () => {
        const email = uniqueEmail("register");

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "New Test Customer",
                email,
                password
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe(
            "User registered successfully"
        );

        expect(response.body.user.name).toBe("New Test Customer");
        expect(response.body.user.email).toBe(email);
        expect(response.body.user.role).toBe("customer");
        expect(response.body.user.isActive).toBe(true);

        expect(response.body.user.password).toBeUndefined();
        expect(response.body.token).toBeUndefined();

        registeredUserIds.push(response.body.user.id);
    });

    test("Registration should reject an already registered email", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Duplicate Customer",
                email: customer.email,
                password
            });

        expect(response.statusCode).toBe(409);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Email is already registered"
        );
    });

    test("Registration should reject a missing name", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                email: uniqueEmail("missing-name"),
                password
            });

        expect(response.statusCode).toBe(400);
    });

    test("Registration should reject an invalid email", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Invalid Email Customer",
                email: "invalid-email",
                password
            });

        expect(response.statusCode).toBe(400);
    });

    test("Registration should reject a password shorter than 8 characters", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Short Password Customer",
                email: uniqueEmail("short-password"),
                password: "123"
            });

        expect(response.statusCode).toBe(400);
    });

    test("Registration should reject a name shorter than 2 characters", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "A",
                email: uniqueEmail("short-name"),
                password
            });

        expect(response.statusCode).toBe(400);
    });

    // LOGIN TESTS

    test("User should login successfully with valid credentials", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: customer.email,
                password
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe("Login successful");

        expect(response.body.token).toBeDefined();
        expect(typeof response.body.token).toBe("string");

        expect(response.body.user.email).toBe(customer.email);
        expect(response.body.user.role).toBe("customer");
        expect(response.body.user.password).toBeUndefined();
    });

    test("Login should reject an incorrect password", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: customer.email,
                password: "WrongPass123"
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe(
            "Invalid email or password"
        );
    });

    test("Login should reject an unregistered email", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: uniqueEmail("unknown"),
                password
            });

        expect(response.statusCode).toBe(401);
    });

    test("Inactive user should not login", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: inactiveUser.email,
                password
            });

        expect(response.statusCode).toBe(403);
        expect(response.body.message).toBe(
            "Your account is inactive"
        );
    });

    test("Login should reject an invalid email format", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "not-an-email",
                password
            });

        expect(response.statusCode).toBe(400);
    });

    // PROFILE TESTS

    test("Authenticated customer should retrieve their profile", async () => {
        const response = await request(app)
            .get("/api/auth/profile")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe(
            "Profile fetched successfully"
        );

        expect(response.body.user.id).toBe(
            customer._id.toString()
        );

        expect(response.body.user.name).toBe(
            "Authentication Customer"
        );

        expect(response.body.user.email).toBe(customer.email);
        expect(response.body.user.role).toBe("customer");
        expect(response.body.user.isActive).toBe(true);

        expect(response.body.user.password).toBeUndefined();
    });

    test("Unauthenticated user should not access profile", async () => {
        const response = await request(app)
            .get("/api/auth/profile");

        expect(response.statusCode).toBe(401);
    });

    test("User should not access profile with an invalid token", async () => {
        const response = await request(app)
            .get("/api/auth/profile")
            .set("Authorization", "Bearer invalid-token");

        expect(response.statusCode).toBe(401);
    });

    test("Inactive user should not access protected profile", async () => {
        const generateToken = require("../../utils/generateToken");
        const inactiveToken = generateToken(inactiveUser._id);

        const response = await request(app)
            .get("/api/auth/profile")
            .set("Authorization", `Bearer ${inactiveToken}`);

        expect(response.statusCode).toBe(403);
    });

    // PASSWORD SECURITY TEST

    test("User password should be stored as a hash, not plain text", async () => {
        const storedUser = await User.findById(customer._id)
            .select("+password");

        expect(storedUser.password).not.toBe(password);
        expect(storedUser.password).toMatch(/^\$2[aby]\$/);
    });
});
