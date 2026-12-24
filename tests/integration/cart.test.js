
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../../app");

const User = require("../../models/User");
const Product = require("../../models/Product");
const Cart = require("../../models/Cart");

describe("Cart API Integration Tests", () => {
    let customer;
    let admin;
    let customerToken;
    let adminToken;
    let product;
    let inactiveProduct;

    const password = "TestPass123";

    const uniqueEmail = (role) =>
        `cart-${role}-${new mongoose.Types.ObjectId()}@test.com`;

    const createUser = async (role) => {
        return User.create({
            name: `Cart Test ${role}`,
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
        customer = await createUser("customer");
        admin = await createUser("admin");

        customerToken = await loginAndGetToken(customer.email);
        adminToken = await loginAndGetToken(admin.email);

        product = await Product.create({
            name: "Cart Integration Product",
            description: "Product created for cart integration testing",
            price: 2500,
            category: "electronics",
            stock: 15,
            isActive: true
        });

        inactiveProduct = await Product.create({
            name: "Inactive Cart Product",
            description: "Inactive product for cart testing",
            price: 1000,
            category: "accessories",
            stock: 10,
            isActive: false
        });
    });

    // Keep each test independent.
    beforeEach(async () => {
        await Cart.deleteOne({ user: customer._id });
    });

    afterAll(async () => {
        await Cart.deleteOne({ user: customer?._id });

        await Product.deleteMany({
            _id: {
                $in: [
                    product?._id,
                    inactiveProduct?._id
                ].filter(Boolean)
            }
        });

        await User.deleteMany({
            _id: {
                $in: [
                    customer?._id,
                    admin?._id
                ].filter(Boolean)
            }
        });
    });

    // ADD TO CART

    test("Customer should add a product to cart successfully", async () => {
        const response = await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: product._id.toString(),
                quantity: 2
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe(
            "Product added to cart successfully"
        );

        expect(response.body.cart.items).toHaveLength(1);
        expect(response.body.cart.items[0].quantity).toBe(2);
    });

    test("Customer should add a product with default quantity", async () => {
        const response = await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: product._id.toString()
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.cart.items[0].quantity).toBe(1);
    });

    test("Adding an existing product should increase its quantity", async () => {
        await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: product._id.toString(),
                quantity: 2
            });

        const response = await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: product._id.toString(),
                quantity: 3
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.cart.items).toHaveLength(1);
        expect(response.body.cart.items[0].quantity).toBe(5);
    });

    test("Customer should not add more quantity than available stock", async () => {
        const response = await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: product._id.toString(),
                quantity: 100
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Only 15 units are available"
        );
    });

    test("Customer should not add an inactive product", async () => {
        const response = await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: inactiveProduct._id.toString(),
                quantity: 1
            });

        expect(response.statusCode).toBe(404);
    });

    test("Customer should not add a nonexistent product", async () => {
        const response = await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: new mongoose.Types.ObjectId().toString(),
                quantity: 1
            });

        expect(response.statusCode).toBe(404);
    });

    test("Customer should not add an invalid quantity", async () => {
        const response = await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: product._id.toString(),
                quantity: 0
            });

        expect(response.statusCode).toBe(400);
    });

    // GET CART

    test("Customer should retrieve an empty cart", async () => {
        const response = await request(app)
            .get("/api/cart")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe("Your cart is empty");
        expect(response.body.count).toBe(0);
        expect(response.body.subtotal).toBe(0);
        expect(response.body.items).toHaveLength(0);
    });

    test("Customer should retrieve cart items and correct subtotal", async () => {
        await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: product._id.toString(),
                quantity: 2
            });

        const response = await request(app)
            .get("/api/cart")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.count).toBe(1);
        expect(response.body.subtotal).toBe(5000);

        expect(response.body.items[0].quantity).toBe(2);
        expect(response.body.items[0].itemSubtotal).toBe(5000);
        expect(response.body.items[0].available).toBe(true);
        expect(response.body.items[0].availabilityMessage).toBe(
            "Available"
        );
    });

    test("Cart should report insufficient stock when product stock decreases", async () => {
        await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: product._id.toString(),
                quantity: 5
            });

        await Product.updateOne(
            { _id: product._id },
            { $set: { stock: 2 } }
        );

        const response = await request(app)
            .get("/api/cart")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.items[0].available).toBe(false);
        expect(response.body.items[0].itemSubtotal).toBe(12500);
        expect(response.body.items[0].availabilityMessage).toBe(
            "Only 2 units are currently available"
        );

        // Restore fixture stock for other tests.
        await Product.updateOne(
            { _id: product._id },
            { $set: { stock: 15 } }
        );
    });

    // UPDATE CART ITEM

    test("Customer should update cart item quantity", async () => {
        await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: product._id.toString(),
                quantity: 2
            });

        const response = await request(app)
            .patch(`/api/cart/items/${product._id}`)
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                quantity: 4
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe(
            "Cart quantity updated successfully"
        );
        expect(response.body.cart.items[0].quantity).toBe(4);
    });

    test("Customer should not update quantity beyond available stock", async () => {
        const response = await request(app)
            .patch(`/api/cart/items/${product._id}`)
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                quantity: 100
            });

        expect(response.statusCode).toBe(400);
    });

    test("Customer should not update a product absent from cart", async () => {
        const response = await request(app)
            .patch(`/api/cart/items/${product._id}`)
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                quantity: 2
            });

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe("Cart not found");
    });

    test("Customer should not update with an invalid quantity", async () => {
        const response = await request(app)
            .patch(`/api/cart/items/${product._id}`)
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                quantity: 0
            });

        expect(response.statusCode).toBe(400);
    });

    // REMOVE CART ITEM

    test("Customer should remove a product from cart", async () => {
        await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: product._id.toString(),
                quantity: 2
            });

        const response = await request(app)
            .delete(`/api/cart/items/${product._id}`)
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe(
            "Product removed from cart"
        );

        const cart = await Cart.findOne({ user: customer._id });
        expect(cart.items).toHaveLength(0);
    });

    test("Customer should not remove a product absent from cart", async () => {
        await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: product._id.toString(),
                quantity: 1
            });

        const anotherProductId = new mongoose.Types.ObjectId();

        const response = await request(app)
            .delete(`/api/cart/items/${anotherProductId}`)
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe(
            "Product not found in cart"
        );
    });

    // CLEAR CART

    test("Customer should clear the cart successfully", async () => {
        await request(app)
            .post("/api/cart/items")
            .set("Authorization", `Bearer ${customerToken}`)
            .send({
                productId: product._id.toString(),
                quantity: 2
            });

        const response = await request(app)
            .delete("/api/cart")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe(
            "Cart cleared successfully"
        );

        const cart = await Cart.findOne({ user: customer._id });
        expect(cart.items).toHaveLength(0);
    });

    test("Customer should receive a success response when clearing a nonexistent cart", async () => {
        const response = await request(app)
            .delete("/api/cart")
            .set("Authorization", `Bearer ${customerToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe("Cart is already empty");
    });

    // AUTHENTICATION AND AUTHORIZATION

    test("Unauthenticated user should not access cart", async () => {
        const response = await request(app)
            .get("/api/cart");

        expect(response.statusCode).toBe(401);
    });

    test("Admin should not access customer cart endpoints", async () => {
        const response = await request(app)
            .get("/api/cart")
            .set("Authorization", `Bearer ${adminToken}`);

        expect(response.statusCode).toBe(403);
    });
});
