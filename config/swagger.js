const swaggerJsdoc = require("swagger-jsdoc");

const options = {
    definition: {
        openapi: "3.0.0",

        info: {
            title: "ShopSphere API",
            version: "1.0.0",
            description: `
ShopSphere is an e-commerce backend API built with Node.js,
Express.js, MongoDB and Redis.

This documentation provides details about authentication,
products, cart, orders, payments and administration.

API VERSIONING:
The current API version is V1.

Versioned endpoints use the /api/v1 prefix.

DEPRECATED ENDPOINTS:
Legacy endpoints using the /api prefix are deprecated.
Consumers should migrate to their corresponding /api/v1 endpoints.

For example:
Legacy: /api/products
V1: /api/v1/products
`,
            contact: {
                name: "ShopSphere API Support"
            }
        },

        servers: [
            {
                url: "http://localhost:5001",
                description: "Local development server"
            }
        ],

        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Enter your JWT authentication token."
                }
            }
        },

        tags: [
    { name: "Health", description: "API health monitoring" },
    { name: "Authentication", description: "User registration and login" },
    { name: "Admin", description: "Administrative operations" },
    { name: "Monitoring", description: "API performance analytics and metrics" },
    { name: "Products", description: "Product management" },
    { name: "Cart", description: "Shopping cart operations" },
    { name: "Orders", description: "Order management" },
    { name: "Payments", description: "Payment management" }
]
    },

    apis: ["./routes/*.js", "./app.js"]
};

const swaggerSpec = swaggerJsdoc(options);

// Generate V1 documentation from existing API documentation
Object.entries(swaggerSpec.paths).forEach(([path, pathItem]) => {

    // Skip health because no V1 health route is currently mounted
    if (path === "/api/health") {
        return;
    }

    // Only process legacy API paths
    if (!path.startsWith("/api/")) {
        return;
    }

    // Create corresponding V1 path
    const versionedPath = path.replace(/^\/api\//, "/api/v1/");

    // Copy existing documentation for V1
    const versionedPathItem = JSON.parse(
        JSON.stringify(pathItem)
    );

    // Mark legacy operations as deprecated
    Object.values(pathItem).forEach(operation => {
        if (
            operation &&
            typeof operation === "object" &&
            operation.responses
        ) {
            operation.deprecated = true;
        }
    });

    // Register V1 documentation
    swaggerSpec.paths[versionedPath] = versionedPathItem;
});

module.exports = swaggerSpec;