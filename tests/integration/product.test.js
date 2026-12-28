
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../../app");

const User = require("../../models/User");
const Product = require("../../models/Product");

describe("Product API Integration Tests", () => {
    let admin;
    let customer;
    let adminToken;
    let customerToken;
    let product;

    const password = "TestPass123";

    const uniqueEmail = (role) =>
        `product-${role}-${new mongoose.Types.ObjectId()}@test.com`;

    const createUser = async (role) => {
        return User.create({
            name: `Product Test ${role}`,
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

        product = await Product.create({
            name: "Product Integration Test",
            description: "Product created for automated testing",
            price: 2500,
            category: "electronics",
            stock: 15,
            isActive: true
        });
    });

    afterAll(async () => {
        if (product?._id) {
            await Product.deleteOne({ _id: product._id });
        }

        await User.deleteMany({
            _id: {
                $in: [admin?._id, customer?._id].filter(Boolean)
            }
        });
    });

    test("Public should retrieve all active products", async () => {
        const response = await request(app)
            .get("/api/products");

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.products).toBeDefined();

        expect(
            response.body.products.some(
                item => item._id === product._id.toString()
            )
        ).toBe(true);
    });

    test("Public should retrieve a product by ID", async () => {
        const response = await request(app)
            .get(`/api/products/${product._id}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.product.name).toBe(
            "Product Integration Test"
        );
    });

    test("Public should search products by name", async () => {
        const response = await request(app)
            .get("/api/products?search=Product Integration Test");

        expect(response.statusCode).toBe(200);

        expect(
            response.body.products.some(
                item => item._id === product._id.toString()
            )
        ).toBe(true);
    });

    test("Public should filter products by category", async () => {
        const response = await request(app)
            .get("/api/products?category=electronics");

        expect(response.statusCode).toBe(200);

        expect(
            response.body.products.every(
                item => item.category === "electronics"
            )
        ).toBe(true);
    });

    test("Public should reject an invalid price range", async () => {
        const response = await request(app)
            .get("/api/products?minPrice=5000&maxPrice=1000");

        expect(response.statusCode).toBe(400);
    });

    test("Public should reject invalid pagination", async () => {
        const response = await request(app)
            .get("/api/products?page=0&limit=10");

        expect(response.statusCode).toBe(400);
    });

    test("Admin should successfully create a product", async () => {
        const response = await request(app)
            .post("/api/products")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                name: "New Integration Product",
                description: "Created through automated integration test",
                price: 1800,
                category: "accessories",
                stock: 8
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);

        expect(response.body.product.name).toBe(
            "New Integration Product"
        );

        await Product.deleteOne({
            _id: response.body.product._id
        });
    });

    test("Customer should not create a product", async () => {
        const response = await request(app)
            .post("/api/products")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                name: "Unauthorized Product",
                description: "Should not be created",
                price: 100,
                category: "accessories",
                stock: 5
            });

        expect(response.statusCode).toBe(403);
    });

    test("Admin should successfully update a product", async () => {
        const response = await request(app)
            .put(`/api/products/${product._id}`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                price: 3000,
                stock: 20
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.product.price).toBe(3000);
        expect(response.body.product.stock).toBe(20);
    });

    test("Customer should not update a product", async () => {
        const response = await request(app)
            .put(`/api/products/${product._id}`)
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                price: 500
            });

        expect(response.statusCode).toBe(403);
    });

    test("Admin should soft-delete a product", async () => {
        const response = await request(app)
            .delete(`/api/products/${product._id}`)
            .set("Authorization", `Bearer ${adminToken}`);

        expect(response.statusCode).toBe(200);

        const deletedProduct = await Product.findById(product._id);

        expect(deletedProduct.isActive).toBe(false);
    });

    test("Inactive product should not appear in public product details", async () => {
        const response = await request(app)
            .get(`/api/products/${product._id}`);

        expect(response.statusCode).toBe(404);
    });

    test("Invalid product ID should return 400", async () => {
        const response = await request(app)
            .get("/api/products/invalid-id");

        expect(response.statusCode).toBe(400);
    });
    it("should reject search queries longer than 100 characters", async () => {
    const response = await request(app)
        .get("/api/products")
        .query({ search: "a".repeat(101) });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
});
it("should reject invalid sorting options", async () => {
    const response = await request(app)
        .get("/api/products")
        .query({ sort: "malicious_sort" });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
});

it("should reject product limits greater than 100", async () => {
    const response = await request(app)
        .get("/api/products")
        .query({ limit: 101 });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
});
    it("should treat regex special characters as literal search text", async () => {
    const response = await request(app)
        .get("/api/products")
        .query({ search: ".*" });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.products).toHaveLength(0);
});

    it("Legacy API should return deprecation headers", async () => {
        const response = await request(app)
            .get("/api/products");

        expect(response.statusCode).toBe(200);
        expect(response.headers.deprecation).toBe("@1798416000");
        expect(response.headers.link).toBe(
            "</api/v1/products>; rel=\"successor-version\""
        );
    });

    it("V1 API should not return deprecation headers", async () => {
        const response = await request(app)
            .get("/api/v1/products");

        expect(response.statusCode).toBe(200);
        expect(response.headers.deprecation).toBeUndefined();
        expect(response.headers.link).toBeUndefined();
    });
});
