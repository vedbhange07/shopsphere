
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
    
    test("Customer should receive 400 when shipping address is missing", async () => {
        const response = await request(app)
            .post("/api/orders")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({});

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors).toBeDefined();
    });


    test("Customer should receive 400 when placing an order with an empty cart", async () => {
        const response = await request(app)
            .post("/api/orders")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({ shippingAddress });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
    });
    
    test("Customer should receive 400 when cart contains an unavailable product", async () => {
    const inactiveProduct = await Product.create({
        name: "Inactive Test Product",
        description: "Product used for unavailable product testing",
        price: 500,
        category: "electronics",
        stock: 10,
        isActive: false
    });

    await Cart.findOneAndUpdate(
    { user: customer._id },
    {
        $set: {
            items: [
                {
                    product: inactiveProduct._id,
                    quantity: 1
                }
            ]
        }
    },
    { new: true }
);

    const response = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ shippingAddress });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);

    expect(
        await Order.countDocuments({ user: customer._id })
    ).toBe(1);

    await Product.deleteOne({ _id: inactiveProduct._id });
});

test("Customer should receive 400 when requested quantity exceeds available stock", async () => {
    const lowStockProduct = await Product.create({
        name: "Low Stock Test Product",
        description: "Product used for stock validation testing",
        price: 500,
        category: "electronics",
        stock: 2,
        isActive: true
    });

    await Cart.findOneAndUpdate(
        { user: customer._id },
        {
            $set: {
                items: [
                    {
                        product: lowStockProduct._id,
                        quantity: 5
                    }
                ]
            }
        },
        { new: true }
    );

    const response = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ shippingAddress });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);

    const updatedProduct = await Product.findById(lowStockProduct._id);
    expect(updatedProduct.stock).toBe(2);

    expect(
        await Order.countDocuments({ user: customer._id })
    ).toBe(1);

    await Product.deleteOne({ _id: lowStockProduct._id });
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
    test("Customer should retrieve their own order by ID", async () => {
    const response = await request(app)
        .get(`/api/orders/${customerOrderId}`)
        .set("Authorization", `Bearer ${customerToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.order._id).toBe(customerOrderId);
});
test("Customer should receive 404 when order does not exist", async () => {
    const nonExistentOrderId = new mongoose.Types.ObjectId();

    const response = await request(app)
        .get(`/api/orders/${nonExistentOrderId}`)
        .set("Authorization", `Bearer ${customerToken}`);

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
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

    test("Admin should retrieve orders with pagination", async () => {
    const response = await request(app)
        .get("/api/orders/admin/all?page=1&limit=1")
        .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.currentPage).toBe(1);
    expect(response.body.orders).toHaveLength(1);
    expect(response.body.totalPages).toBeGreaterThanOrEqual(1);
});

    test("Admin should successfully update order status from pending to confirmed", async () => {
    const response = await request(app)
        .patch(`/api/orders/admin/${customerOrderId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
            orderStatus: "confirmed"
        });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.order.orderStatus).toBe("confirmed");
});

test("Customer should successfully cancel a pending order and restore product stock", async () => {
    const cancellationProduct = await Product.create({
        name: "Cancellation Test Product",
        description: "Product used for order cancellation testing",
        price: 800,
        category: "electronics",
        stock: 10,
        isActive: true
    });

    await Cart.findOneAndUpdate(
        { user: customer._id },
        {
            $set: {
                items: [
                    {
                        product: cancellationProduct._id,
                        quantity: 3
                    }
                ]
            }
        },
        { new: true }
    );

    const orderResponse = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({ shippingAddress });

    expect(orderResponse.statusCode).toBe(201);

    const newOrderId = orderResponse.body.order._id;

    const response = await request(app)
        .patch(`/api/orders/${newOrderId}/cancel`)
        .set("Authorization", `Bearer ${customerToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.order.orderStatus).toBe("cancelled");

    const updatedProduct = await Product.findById(cancellationProduct._id);
    expect(updatedProduct.stock).toBe(10);

    await Product.deleteOne({ _id: cancellationProduct._id });
});

test("Customer should not cancel an order that has been shipped", async () => {
    const shippedProduct = await Product.create({
        name: "Shipped Order Test Product",
        description: "Product used for shipped order testing",
        price: 500,
        category: "electronics",
        stock: 5,
        isActive: true
    });

    const shippedOrder = await Order.create({
        user: customer._id,
        items: [
            {
                product: shippedProduct._id,
                name: shippedProduct.name,
                price: shippedProduct.price,
                quantity: 1,
                itemTotal: 500
            }
        ],
        shippingAddress,
        totalAmount: 500,
        orderStatus: "shipped"
    });

    const response = await request(app)
        .patch(`/api/orders/${shippedOrder._id}/cancel`)
        .set("Authorization", `Bearer ${customerToken}`);

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);

    const unchangedOrder = await Order.findById(shippedOrder._id);
    expect(unchangedOrder.orderStatus).toBe("shipped");

    const unchangedProduct = await Product.findById(shippedProduct._id);
    expect(unchangedProduct.stock).toBe(5);

    await Order.deleteOne({ _id: shippedOrder._id });
    await Product.deleteOne({ _id: shippedProduct._id });
});

test("Customer should receive 409 when cancelling an order with a missing product", async () => {
    const missingProductId = new mongoose.Types.ObjectId();

    const order = await Order.create({
        user: customer._id,
        items: [
            {
                product: missingProductId,
                name: "Deleted Test Product",
                price: 500,
                quantity: 2,
                itemTotal: 1000
            }
        ],
        shippingAddress,
        totalAmount: 1000,
        orderStatus: "pending"
    });

    const response = await request(app)
        .patch(`/api/orders/${order._id}/cancel`)
        .set("Authorization", `Bearer ${customerToken}`);

    expect(response.statusCode).toBe(409);
    expect(response.body.success).toBe(false);

    const unchangedOrder = await Order.findById(order._id);
    expect(unchangedOrder.orderStatus).toBe("pending");

    await Order.deleteOne({ _id: order._id });
});

test("Customer should not cancel another customer's order", async () => {
    const response = await request(app)
        .patch(`/api/orders/${customerOrderId}/cancel`)
        .set("Authorization", `Bearer ${anotherCustomerToken}`);

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);

    const unchangedOrder = await Order.findById(customerOrderId);
    expect(unchangedOrder.orderStatus).toBe("confirmed");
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

    test("Admin should receive 404 when updating a non-existent order", async () => {
    const nonExistentOrderId = new mongoose.Types.ObjectId();

    const response = await request(app)
        .patch(`/api/orders/admin/${nonExistentOrderId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ orderStatus: "confirmed" });

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
});
});
