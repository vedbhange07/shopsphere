
const {
    recordRequest,
    getMetrics,
    resetMetrics
} = require("../utils/monitoringService");

describe("Monitoring Service Unit Tests", () => {
    beforeEach(() => {
        resetMetrics();
    });

    test("Should return empty metrics initially", () => {
        const metrics = getMetrics();

        expect(metrics.totalRequests).toBe(0);
        expect(metrics.averageResponseTime).toBe(0);
        expect(metrics.mostUsedEndpoint).toBeNull();
        expect(metrics.slowestEndpoint).toBeNull();
        expect(metrics.endpoints).toHaveLength(0);
    });

    test("Should calculate total requests and average response time", () => {
        recordRequest("GET", "/products", 200, 100);
        recordRequest("GET", "/products", 200, 200);

        const metrics = getMetrics();

        expect(metrics.totalRequests).toBe(2);
        expect(metrics.averageResponseTime).toBe(150);
    });

    test("Should identify the most-used endpoint", () => {
        recordRequest("GET", "/products", 200, 100);
        recordRequest("GET", "/products", 200, 150);
        recordRequest("POST", "/orders", 201, 200);

        const metrics = getMetrics();

        expect(metrics.mostUsedEndpoint.endpoint).toBe("/products");
        expect(metrics.mostUsedEndpoint.totalRequests).toBe(2);
    });

    test("Should identify the slowest endpoint", () => {
        recordRequest("GET", "/products", 200, 100);
        recordRequest("POST", "/orders", 201, 500);

        const metrics = getMetrics();

        expect(metrics.slowestEndpoint.endpoint).toBe("/orders");
        expect(metrics.slowestEndpoint.averageResponseTime).toBe(500);
    });

    test("Should track HTTP status codes", () => {
        recordRequest("GET", "/products", 200, 100);
        recordRequest("GET", "/products", 404, 150);

        const metrics = getMetrics();

        expect(metrics.endpoints[0].statusCodes).toEqual({
            200: 1,
            404: 1
        });
    });

    test("Should reset all monitoring metrics", () => {
        recordRequest("GET", "/products", 200, 100);

        resetMetrics();

        const metrics = getMetrics();

        expect(metrics.totalRequests).toBe(0);
        expect(metrics.endpoints).toHaveLength(0);
    });
});
