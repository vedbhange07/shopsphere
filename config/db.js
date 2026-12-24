
const mongoose = require("mongoose");

const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is missing from environment variables");
    }

    const connection = await mongoose.connect(
        process.env.MONGO_URI,
        {
            serverSelectionTimeoutMS: 5000
        }
    );

    console.log(
        `MongoDB Connected: ${connection.connection.host}`
    );

    return connection;
};

module.exports = connectDB;
