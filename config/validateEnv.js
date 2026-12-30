
const validateEnv = () => {
    const environment = process.env.NODE_ENV || "development";

    if (!["development", "production", "test"].includes(environment)) {
        throw new Error("Invalid NODE_ENV value");
    }

    const requiredVariables = [
        "MONGO_URI",
        "JWT_SECRET"
    ];

    // Production requires explicit external service configuration.
    if (environment === "production") {
        requiredVariables.push(
            "CLIENT_URL",
            "REDIS_HOST",
            "REDIS_PORT"
        );
    }

    const missingVariables = requiredVariables.filter(
        variable => !process.env[variable]?.trim()
    );

    if (missingVariables.length > 0) {
        throw new Error(
            `Missing environment variables: ${missingVariables.join(", ")}`
        );
    }

    if (process.env.JWT_SECRET.length < 32) {
        throw new Error(
            "JWT_SECRET must contain at least 32 characters"
        );
    }

    const redisPort = process.env.REDIS_PORT;

    if (redisPort !== undefined) {
        const port = Number(redisPort);

        if (
            !Number.isInteger(port) ||
            port < 1 ||
            port > 65535
        ) {
            throw new Error("REDIS_PORT must be between 1 and 65535");
        }
    }

    if (environment === "production") {
        const origins = process.env.CLIENT_URL
            .split(",")
            .map(origin => origin.trim());

        const invalidOrigin = origins.some(origin => {
            try {
                const url = new URL(origin);

                return (
                    !["http:", "https:"].includes(url.protocol) ||
                    !url.host
                );
            } catch {
                return true;
            }
        });

        if (invalidOrigin) {
            throw new Error("CLIENT_URL contains an invalid origin");
        }
    }

    console.log("Environment validation successful.");
};

module.exports = validateEnv;
