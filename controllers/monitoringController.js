const { getMetrics } = require("../utils/monitoringService");

// GET API performance analytics
const getMonitoringMetrics = async (req, res) => {
    try {
        const metrics = getMetrics();

        res.status(200).json({
            success: true,
            message: "API monitoring metrics retrieved successfully",
            metrics
        });

    } catch (error) {
        console.error("Monitoring Controller Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve monitoring metrics"
        });
    }
};

module.exports = {
    getMonitoringMetrics
};