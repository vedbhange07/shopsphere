const metrics = {
    totalRequests: 0,
    totalResponseTime: 0,
    endpoints: {}
};

// Record completed API requests
const recordRequest = (method, endpoint, statusCode, responseTime) => {
    metrics.totalRequests++;

    metrics.totalResponseTime += responseTime;

    const key = `${method} ${endpoint}`;

    if (!metrics.endpoints[key]) {
        metrics.endpoints[key] = {
            method,
            endpoint,
            totalRequests: 0,
            totalResponseTime: 0,
            averageResponseTime: 0,
            statusCodes: {}
        };
    }

    const endpointMetrics = metrics.endpoints[key];

    endpointMetrics.totalRequests++;

    endpointMetrics.totalResponseTime += responseTime;

    endpointMetrics.averageResponseTime =
        Number(
            (
                endpointMetrics.totalResponseTime /
                endpointMetrics.totalRequests
            ).toFixed(2)
        );

    endpointMetrics.statusCodes[statusCode] =
        (endpointMetrics.statusCodes[statusCode] || 0) + 1;
};


// Return monitoring metrics
const getMetrics = () => {
    const endpoints = Object.values(metrics.endpoints);

    const mostUsedEndpoint = endpoints.length
        ? [...endpoints].sort(
            (a, b) => b.totalRequests - a.totalRequests
        )[0]
        : null;

    const slowestEndpoint = endpoints.length
        ? [...endpoints].sort(
            (a, b) => b.averageResponseTime - a.averageResponseTime
        )[0]
        : null;

    return {
        totalRequests: metrics.totalRequests,

        averageResponseTime: metrics.totalRequests
            ? Number(
                (
                    metrics.totalResponseTime /
                    metrics.totalRequests
                ).toFixed(2)
            )
            : 0,

        mostUsedEndpoint,
        slowestEndpoint,
        endpoints
    };
};


// Reset metrics (useful for automated tests)
const resetMetrics = () => {
    metrics.totalRequests = 0;
    metrics.totalResponseTime = 0;
    metrics.endpoints = {};
};

module.exports = {
    recordRequest,
    getMetrics,
    resetMetrics
};