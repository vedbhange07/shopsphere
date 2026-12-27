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
            { name: "Products", description: "Product management" },
            { name: "Cart", description: "Shopping cart operations" },
            { name: "Orders", description: "Order management" },
            { name: "Payments", description: "Payment management" }
        ]
    },

    apis: ["./routes/*.js", "./app.js"]
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;