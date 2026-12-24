module.exports = {
    testEnvironment: "node",

    testMatch: ["**/tests/**/*.test.js"],

    testTimeout: 30000,

    maxWorkers: 1,

    verbose: true,

    setupFilesAfterEnv: ["<rootDir>/tests/setup.js"]
};