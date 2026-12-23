import dns from "node:dns";
import mongoose from "mongoose";

const connectDB = async () => {
  const isProduction =
    process.env.NODE_ENV === "production";

  if (!isProduction) {
    dns.setServers(["8.8.8.8", "8.8.4.4"]);
  }

  try {
    const connection = await mongoose.connect(
      process.env.MONGODB_URI,
      isProduction
        ? { dbName: "splitzy_production" }
        : {}
    );

    console.log(
      `MongoDB connected to database: ${connection.connections[0].name}`
    );
  } catch (error) {
    console.error("MongoDB connection failed");
    throw error;
  }
};

export default connectDB;
