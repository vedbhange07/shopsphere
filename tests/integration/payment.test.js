
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../../app");

const User = require("../../models/User");
const Product = require("../../models/Product");
const Cart = require("../../models/Cart");
const Order = require("../../models/Order");
const Payment = require("../../models/Payment");

describe("Payment API Integration Tests", () => {
    let customer;
    let anotherCustomer;
    let admin;

    let customerToken;
    let anotherCustomerToken;
    let adminToken;

    let product;
    let orderId;
    let paymentId;

    const password = "TestPass123";

    const uniqueEmail = (role) =>
        `payment-${role}-${new mongoose.Types.ObjectId()}@test.com`;

    const createUser = async (role) => {
        return User.create({
            name: `Payment Test ${role}`,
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
            name: "Payment Integration Product",
            description: "Product for payment integration testing",
            price: 1500,
            category: "electronics",
            stock: 10,
            isActive: true
        });

        await Cart.create({
            user: customer._id,
            items: [
                {
                    product: product._id,
                    quantity: 2
                }
            ]
        });

        const orderResponse = await request(app)
            .post("/api/orders")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                shippingAddress: {
                    fullName: "Payment Test Customer",
                    phone: "9876543210",
                    addressLine1: "Test Street",
                    city: "Pune",
                    state: "Maharashtra",
                    postalCode: "411001",
                    country: "India"
                }
            });

        expect(orderResponse.statusCode).toBe(201);

        orderId = orderResponse.body.order._id;
    });

    afterAll(async () => {
        await Payment.deleteMany({
            user: {
                $in: [
                    customer?._id,
                    anotherCustomer?._id
                ].filter(Boolean)
            }
        });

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

    test("Customer should successfully create a payment", async () => {
        const response = await request(app)
            .post("/api/payments")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                orderId,
                paymentMethod: "upi"
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.payment.amount).toBe(3000);
        expect(response.body.payment.paymentStatus).toBe("pending");

        paymentId = response.body.payment._id;
    });

    test("Customer should not create duplicate payment", async () => {
        const response = await request(app)
            .post("/api/payments")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                orderId,
                paymentMethod: "card"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
    });

    test("Unauthenticated user should not create payment", async () => {
        const response = await request(app)
            .post("/api/payments")
            .send({
                orderId,
                paymentMethod: "upi"
            });

        expect(response.statusCode).toBe(401);
    });

    test("Customer should not access another customer's payment", async () => {
        const response = await request(app)
            .get(`/api/payments/${paymentId}`)
            .set("Authorization", `Bearer ${anotherCustomerToken}`);

        expect(response.statusCode).toBe(404);
    });

    test("Customer should retrieve their payment history", async () => {
        const response = await request(app)
            .get("/api/payments/my-payments")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.count).toBeGreaterThanOrEqual(1);
    });

    test("Admin should successfully mark payment as paid", async () => {
        const response = await request(app)
            .patch(`/api/payments/admin/${paymentId}/status`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                paymentStatus: "paid"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.payment.paymentStatus).toBe("paid");

        const updatedOrder = await Order.findById(orderId);

        expect(updatedOrder.paymentStatus).toBe("paid");
    });

    test("Admin should not make an invalid payment status transition", async () => {
        const response = await request(app)
            .patch(`/api/payments/admin/${paymentId}/status`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                paymentStatus: "failed"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
    });

    test("Customer should not update payment status", async () => {
        const response = await request(app)
            .patch(`/api/payments/admin/${paymentId}/status`)
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                paymentStatus: "refunded"
            });

        expect(response.statusCode).toBe(403);
    });

    test("Admin should retrieve all payments", async () => {
        const response = await request(app)
            .get("/api/payments/admin/all")
            .set("Authorization", `Bearer ${adminToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.totalPayments).toBeGreaterThanOrEqual(1);
    });

    test("Admin should filter payments by status", async () => {
        const response = await request(app)
            .get("/api/payments/admin/all?paymentStatus=paid")
            .set("Authorization", `Bearer ${adminToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);

        expect(
            response.body.payments.every(
                payment => payment.paymentStatus === "paid"
            )
        ).toBe(true);
    });

    test("Invalid payment status filter should return 400", async () => {
        const response = await request(app)
            .get("/api/payments/admin/all?paymentStatus=unknown")
            .set("Authorization", `Bearer ${adminToken}`);

        expect(response.statusCode).toBe(400);
    });
});
