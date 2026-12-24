
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../../app");

const User = require("../../models/User");
const Product = require("../../models/Product");
const Cart = require("../../models/Cart");
const Order = require("../../models/Order");

describe("Order API Integration Tests", () => {
    let customerToken;
    let adminToken;
    let anotherCustomerToken;

    let customer;
    let anotherCustomer;
    let admin;

    let product;
    let customerOrderId;

    const testPassword = "TestPass123";

    const shippingAddress = {
        fullName: "Test Customer",
        phone: "9876543210",
        addressLine1: "Test Street",
        city: "Pune",
        state: "Maharashtra",
        postalCode: "411001",
        country: "India"
    };

    const uniqueEmail = (role) =>
        `order-${role}-${new mongoose.Types.ObjectId()}@test.com`;

    const createUser = async (role) => {
        return User.create({
            name: `Test ${role}`,
            email: uniqueEmail(role),
            password: testPassword,
            role
        });
    };

    const loginAndGetToken = async (email) => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email,
                password: testPassword
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.token).toBeDefined();

        return response.body.token;
    };

    beforeAll(async () => {
        customer = await createUser("customer");
        anotherCustomer = await createUser("customer");
        admin = await createUser("admin");

        customerToken = await loginAndGetToken(customer.email);
        anotherCustomerToken = await loginAndGetToken(
            anotherCustomer.email
        );
        adminToken = await loginAndGetToken(admin.email);

        product = await Product.create({
            name: "Integration Test Product",
            description: "Product created for order integration testing",
            price: 1000,
            category: "electronics",
            stock: 20,
            isActive: true
        });
    });

    afterAll(async () => {
        await Order.deleteMany({
            user: {
                $in: [
                    customer?._id,
                    anotherCustomer?._id
                ].filter(Boolean)
            }
        });

        await Cart.deleteMany({
            user: {
                $in: [
                    customer?._id,
                    anotherCustomer?._id
                ].filter(Boolean)
            }
        });

        if (product?._id) {
            await Product.deleteOne({ _id: product._id });
        }

        await User.deleteMany({
            _id: {
                $in: [
                    customer?._id,
                    anotherCustomer?._id,
                    admin?._id
                ].filter(Boolean)
            }
        });
    });

    test("Customer should successfully place an order", async () => {
        await Cart.create({
            user: customer._id,
            items: [
                {
                    product: product._id,
                    quantity: 2
                }
            ]
        });

        const response = await request(app)
            .post("/api/orders")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({ shippingAddress });

        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.order.totalAmount).toBe(2000);

        customerOrderId = response.body.order._id;

        const updatedProduct = await Product.findById(product._id);
        expect(updatedProduct.stock).toBe(18);

        const updatedCart = await Cart.findOne({
            user: customer._id
        });

        expect(updatedCart.items).toHaveLength(0);
    });

    test("Customer should receive 400 when placing an order with an empty cart", async () => {
        const response = await request(app)
            .post("/api/orders")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({ shippingAddress });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
    });

    test("Unauthenticated user should not place an order", async () => {
        const response = await request(app)
            .post("/api/orders")
            .send({ shippingAddress });

        expect(response.statusCode).toBe(401);
    });

    test("Admin should not place a customer order", async () => {
        const response = await request(app)
            .post("/api/orders")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ shippingAddress });

        expect(response.statusCode).toBe(403);
    });

    test("Customer should retrieve their own orders", async () => {
        const response = await request(app)
            .get("/api/orders/my-orders")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.count).toBeGreaterThanOrEqual(1);
    });

    test("Customer should not access another customer's order", async () => {
        const response = await request(app)
            .get(`/api/orders/${customerOrderId}`)
            .set("Authorization", `Bearer ${anotherCustomerToken}`);

        expect(response.statusCode).toBe(404);
    });

    test("Admin should retrieve all orders", async () => {
        const response = await request(app)
            .get("/api/orders/admin/all")
            .set("Authorization", `Bearer ${adminToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.orders).toBeDefined();
    });

    test("Invalid order status transition should return 400", async () => {
        const response = await request(app)
            .patch(`/api/orders/admin/${customerOrderId}/status`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                orderStatus: "delivered"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
    });
});
