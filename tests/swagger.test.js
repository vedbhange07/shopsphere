const swaggerSpec = require("../config/swagger");

describe("Swagger API Documentation", () => {

    test("should use OpenAPI 3.0.0", () => {
        expect(swaggerSpec.openapi).toBe("3.0.0");
    });

    test("should contain correct API information", () => {
        expect(swaggerSpec.info.title).toBe("ShopSphere API");
        expect(swaggerSpec.info.version).toBe("1.0.0");
    });

    test("should contain JWT bearer authentication", () => {
        expect(
            swaggerSpec.components.securitySchemes.bearerAuth
        ).toMatchObject({
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT"
        });
    });

    test("should document the V1 product endpoint", () => {
        expect(swaggerSpec.paths["/api/v1/products"]).toBeDefined();
    });

    test("should mark legacy product endpoint as deprecated", () => {
        expect(
            swaggerSpec.paths["/api/products"].get.deprecated
        ).toBe(true);
    });

    test("should not mark V1 product endpoint as deprecated", () => {
        expect(
            swaggerSpec.paths["/api/v1/products"].get.deprecated
        ).not.toBe(true);
    });

    test("should not document a V1 health endpoint", () => {
        expect(
            swaggerSpec.paths["/api/v1/health"]
        ).toBeUndefined();
    });

});