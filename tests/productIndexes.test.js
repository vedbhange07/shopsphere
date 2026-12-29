const Product = require("../models/Product");

describe("Product Database Index Tests", () => {
    const indexes = Product.schema.indexes().map(([fields]) => fields);

    test("Should have an index for active products sorted by creation date", () => {
        expect(indexes).toContainEqual({
            isActive: 1,
            createdAt: -1
        });
    });

    test("Should have an index for active products sorted by price", () => {
        expect(indexes).toContainEqual({
            isActive: 1,
            price: 1
        });
    });

    test("Should have an index for category filtering and newest sorting", () => {
        expect(indexes).toContainEqual({
            isActive: 1,
            category: 1,
            createdAt: -1
        });
    });
});