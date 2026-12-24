const mongoose = require("mongoose");
const dotenv = require("dotenv");
const os = require("os");

dotenv.config({ quiet: true });

beforeAll(async () => {
    const testMongoUri = process.env.TEST_MONGO_URI;

    if (!testMongoUri || !testMongoUri.includes("/shopsphere_test")) {
        throw new Error(
            "Safety check failed: TEST_MONGO_URI must point to shopsphere_test"
        );
    }

    await mongoose.connect(testMongoUri, {
        serverSelectionTimeoutMS: 5000,
        runtimeAdapters: {
            os: os
        }
    });

    console.log("Test database connected:", mongoose.connection.name);
});

afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
        await mongoose.disconnect();
        console.log("Test database disconnected.");
    }
});