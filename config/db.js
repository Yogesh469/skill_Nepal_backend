
import mongoose from "mongoose";

const connectDb = async () => {
    try {
        if (mongoose.connection.readyState === 1) {
            return mongoose.connection;
        }

        await mongoose.connect(process.env.Mongo_Url);

        console.log(
            `MongoDB connected successfully: ${mongoose.connection.host}`
        );

        return mongoose.connection;

    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        throw error;
    }
};

export default connectDb;
