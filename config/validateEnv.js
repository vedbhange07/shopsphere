
const validateEnv = () => {
    const requiredVariables = [
        "MONGO_URI",
        "JWT_SECRET"
    ];

    const missingVariables = requiredVariables.filter(
        variable => !process.env[variable]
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

    const environment = process.env.NODE_ENV || "development";

    if (!["development", "production", "test"].includes(environment)) {
        throw new Error("Invalid NODE_ENV value");
    }

    console.log("Environment validation successful.");
};

module.exports = validateEnv;
