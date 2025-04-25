import mongoose from "mongoose";
import { DB_NAME } from "../constant.js";

const connectDB = async () => {
  try {
    const MONGODB_URI = process.env.MONGODB_URI;

    if (!MONGODB_URI) {
      throw new Error("❌ MONGODB_URI not found in .env file");
    }

    const connectionInstance = await mongoose.connect(`${MONGODB_URI}/${DB_NAME}`);

    console.log(`✅ MongoDB connected! Host: ${connectionInstance.connection.host}`);
  } catch (error) {
    console.error("❌ MongoDB Connection error:", error.message);
    process.exit(1);
  }
};

export default connectDB;
